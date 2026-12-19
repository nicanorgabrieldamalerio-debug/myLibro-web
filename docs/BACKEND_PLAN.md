# myLibro backend plan (for a real, multi-user deployment)

myLibro currently runs a **pretend server inside each browser** (`src/mock/mockApi.js`, data in localStorage).
That is enough for a demo, but it cannot meet these requirements:

| Requirement | Why the demo cannot meet it | What the server provides |
|---|---|---|
| Data shared across users and devices | Each browser has its own copy of the data | One PostgreSQL database |
| Students and Faculty see only their own records | Checks run in the user's own browser and can be bypassed | Row Level Security (RLS) in the database |
| Only the Admin changes loans and the calendar | Same as above | Database functions that check the Admin role |
| Proprietary e-books are not publicly accessible | PDFs are stored in the browser | Private file storage + short-lived signed links |
| Due reminders arrive even when nobody opens the app | Reminders are created when a page loads | A scheduled job every 15 minutes |
| Notifications reach the borrower's own device | Notifications live in one browser | Notifications table, read by each user's app |

## Recommended stack

**Supabase** (PostgreSQL, Auth, Storage, Row Level Security, scheduled jobs) with the existing React app on **Vercel**.
It has a free tier, works from a static Vercel site, and needs no separate server to maintain.
An Express or Vercel Functions API with a hosted PostgreSQL database (for example Neon) also works; the tables and rules below stay the same.

```
Browser (React on Vercel)
   │  sign in / session ───────────────► Supabase Auth
   │  read & write rows (with user JWT) ► PostgreSQL + Row Level Security
   │  "approve / release / return"  ───► database functions (check Admin role)
   │  "open e-book"  ──────────────────► Edge Function ebook-url ─► private Storage bucket (signed link, 60 s)
   └─ notifications ◄────────────────── pg_cron job every 15 min (due reminders)
```

## Database tables (PostgreSQL)

All times are stored as `timestamptz` and shown in school time (`Asia/Manila`).

```sql
create type user_role as enum ('admin', 'student', 'faculty');
create type account_status as enum ('Pending', 'Active', 'Deactivated');
create type loan_status as enum ('Pending', 'Approved', 'Released', 'Returned', 'Rejected', 'Cancelled');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role user_role not null,
  school_id text not null unique,
  full_name text not null,
  email text not null unique,
  status account_status not null default 'Pending',
  created_at timestamptz not null default now()
);

create table books (
  id bigint generated always as identity primary key,
  title text not null, author text not null, publisher text,
  collection_type text not null, lending_type text not null default 'Loan-out', rightful_place text
);

create table accessions (
  accession_no integer primary key,
  book_id bigint not null references books on delete restrict,
  date_acquired date not null default current_date,
  status text not null default 'Available' check (status in ('Available', 'Reserved', 'Borrowed', 'Missing', 'Disposed'))
);

create table loans (
  id bigint generated always as identity primary key,
  book_id bigint not null references books,
  user_id uuid not null references profiles,
  accession_no integer references accessions,
  request_type text not null check (request_type in ('Room-use', 'Loan-out')),
  status loan_status not null default 'Pending',
  borrow_on date,                                   -- faculty Loan-out: the day they want to pick up the book
  requested_at timestamptz not null default now(),
  approved_at timestamptz, released_at timestamptz, due_at timestamptz, returned_at timestamptz,
  check (status <> 'Released' or (released_at is not null and due_at is not null))
);
-- no duplicate open requests for the same book
create unique index loans_one_open_per_book on loans (user_id, book_id) where status in ('Pending', 'Approved', 'Released');

-- one row per school year; exactly one is current (faculty Loan-out books are due at its end)
create table school_years (
  id bigint generated always as identity primary key,
  name text not null unique,
  start_date date not null, end_date date not null check (end_date > start_date),
  is_current boolean not null default false
);
create unique index one_current_school_year on school_years (is_current) where is_current;
insert into school_years (name, start_date, end_date, is_current) values ('SY 2026–2027', '2026-06-08', '2027-04-08', true);

create table school_calendar (
  id bigint generated always as identity primary key,
  name text not null check (length(name) between 1 and 80),
  type text not null check (type in ('Holiday', 'Closed')),
  start_date date not null,
  end_date date check (end_date is null or end_date >= start_date),
  created_by uuid references profiles, created_at timestamptz not null default now(),
  unique (name, start_date, end_date)
);

create table notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles on delete cascade,
  loan_id bigint references loans on delete cascade,
  type text not null,            -- submitted, approved, rejected, released, cancelled, returned, due_reminder, due_today, overdue
  title text not null, message text not null,
  created_at timestamptz not null default now(), read_at timestamptz,
  unique (user_id, loan_id, type) -- one per loan per kind: no duplicates
);

create table ebooks (
  id bigint generated always as identity primary key,
  title text not null, author text not null,
  storage_path text not null unique,   -- path inside the PRIVATE "ebooks" bucket, never a public URL
  uploaded_at timestamptz not null default now()
);

create table ebook_reads (
  user_id uuid not null references profiles on delete cascade,
  ebook_id bigint not null references ebooks on delete cascade,
  first_opened_at timestamptz not null default now(),
  last_opened_at timestamptz not null default now(),
  last_page integer not null default 1 check (last_page >= 1),
  total_pages integer check (total_pages >= 1),
  status text not null default 'Reading' check (status in ('Reading', 'Completed')),
  primary key (user_id, ebook_id)
);

create table logs (
  id bigint generated always as identity primary key,
  admin_id uuid not null references profiles, action text not null, record text not null,
  created_at timestamptz not null default now()
);
```

## Role checks and the due-date rule (database functions)

The same rule as `src/lib/dueDate.js`, so the server is the single source of truth.

```sql
create or replace function is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and status = 'Active')
$$;
create or replace function is_member() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('student', 'faculty') and status = 'Active')
$$;

-- first day on or after d that is not a weekend or a School Calendar entry
create or replace function next_operating_day(d date) returns date language plpgsql stable as $$
declare i integer := 0;
begin
  while extract(isodow from d) in (6, 7)
     or exists (select 1 from school_calendar c where d between c.start_date and coalesce(c.end_date, c.start_date)) loop
    d := d + 1; i := i + 1;
    if i > 400 then raise exception 'No operating day within a year. Check the School Calendar.'; end if;
  end loop;
  return d;
end $$;

-- last day on or before d that is not a weekend or a School Calendar entry (used for the end of the school year)
create or replace function last_operating_day(d date) returns date language plpgsql stable as $$
declare i integer := 0;
begin
  while extract(isodow from d) in (6, 7)
     or exists (select 1 from school_calendar c where d between c.start_date and coalesce(c.end_date, c.start_date)) loop
    d := d - 1; i := i + 1;
    if i > 400 then raise exception 'No operating day within a year. Check the School Calendar.'; end if;
  end loop;
  return d;
end $$;

-- Students: next school day 9:00 AM. Faculty Loan-out: 5:00 PM on the last open day of the current school year.
-- Room-use: same day 5:00 PM. School time = Asia/Manila.
create or replace function compute_due(released timestamptz, borrower user_role, req_type text) returns timestamptz language plpgsql stable as $$
declare day date := (released at time zone 'Asia/Manila')::date; last_day date;
begin
  if req_type = 'Room-use' then return (day + time '17:00') at time zone 'Asia/Manila'; end if;
  if borrower = 'faculty' then
    select last_operating_day(end_date) into last_day from school_years where is_current;
    if last_day is null or day > last_day then raise exception 'The school year has ended. Set the next school year first.'; end if;
    return (last_day + time '17:00') at time zone 'Asia/Manila';
  end if;
  return (next_operating_day(day + 1) + time '09:00') at time zone 'Asia/Manila';
end $$;

-- Request = insert through this function only (no direct insert policy on loans), so the limits and the borrow date are checked on the server.
-- Students: 1 open Loan-out at a time. Faculty: 3 Loan-out books per school year (Rejected and Cancelled do not count).
-- Every Active Admin gets a 'new_request' notification; for faculty Loan-out it includes the borrow date and the due date.
create or replace function request_loan(p_book bigint, p_type text, p_borrow_on date default null) returns loans
language plpgsql security definer set search_path = public as $$
declare me profiles; sy school_years; l loans; used integer; due timestamptz;
begin
  if not is_member() then raise exception 'Sign in with an active account.'; end if;
  select * into me from profiles where id = auth.uid();
  select * into sy from school_years where is_current;
  if p_type = 'Loan-out' and me.role = 'faculty' then
    if p_borrow_on is null or p_borrow_on < (now() at time zone 'Asia/Manila')::date
       or p_borrow_on > last_operating_day(sy.end_date) or p_borrow_on <> next_operating_day(p_borrow_on)
    then raise exception 'Choose an open school day within the school year as the borrow date.'; end if;
    select count(*) into used from loans where user_id = me.id and request_type = 'Loan-out' and status not in ('Rejected', 'Cancelled')
      and coalesce(borrow_on, (coalesce(released_at, requested_at) at time zone 'Asia/Manila')::date) between sy.start_date and sy.end_date;
    if used >= 3 then raise exception 'You have reached the limit of 3 Loan-out books for %.', sy.name; end if;
  else
    p_borrow_on := null;
    if p_type = 'Loan-out' and exists (select 1 from loans where user_id = me.id and request_type = 'Loan-out' and status in ('Pending', 'Approved', 'Released'))
    then raise exception 'Students can have 1 Loan-out book at a time.'; end if;
  end if;
  insert into loans (book_id, user_id, request_type, borrow_on) values (p_book, me.id, p_type, p_borrow_on) returning * into l;
  due := compute_due(coalesce((p_borrow_on + time '09:00') at time zone 'Asia/Manila', now()), me.role, p_type);
  insert into notifications (user_id, loan_id, type, title, message)
    select a.id, l.id, 'new_request', 'New borrowing request',
           me.full_name || ' sent a ' || p_type || ' request' || coalesce('. Borrow date: ' || to_char(p_borrow_on, 'Dy, Mon FMDD, YYYY')
             || '. Due date: ' || to_char(due at time zone 'Asia/Manila', 'Dy, Mon FMDD, YYYY, FMHH12:MI AM'), '') || '.'
    from profiles a where a.role = 'admin' and a.status = 'Active'
    on conflict do nothing;
  return l;
end $$;

-- Release = actual loan-out. The due date is calculated here, once, and stored.
create or replace function release_loan(p_loan bigint) returns loans language plpgsql security definer set search_path = public as $$
declare l loans; r user_role;
begin
  if not is_admin() then raise exception 'Only the Admin can release books.'; end if;
  select * into l from loans where id = p_loan for update;
  if l.status is distinct from 'Approved' then raise exception 'This request is not waiting for release.'; end if;
  select role into r from profiles where id = l.user_id;
  update loans set status = 'Released', released_at = now(), due_at = compute_due(now(), r, l.request_type)
    where id = p_loan returning * into l;
  update accessions set status = 'Borrowed' where accession_no = l.accession_no;
  insert into notifications (user_id, loan_id, type, title, message)
    values (l.user_id, l.id, 'released', 'Book released to you',
            'Return it by ' || to_char(l.due_at at time zone 'Asia/Manila', 'Dy, Mon FMDD, YYYY, FMHH12:MI AM') || '.')
    on conflict do nothing;
  insert into logs (admin_id, action, record) values (auth.uid(), 'Updated', 'Request R' || l.id);
  return l;
end $$;
-- approve_loan, reject_loan, cancel_loan and return_loan follow the same pattern (check is_admin(), lock the row, check the status, notify).
```

## Row Level Security (who can see and change what)

```sql
alter table profiles enable row level security;
create policy "own profile or admin" on profiles for select using (id = auth.uid() or is_admin());

alter table loans enable row level security;
create policy "own loans or admin" on loans for select using (user_id = auth.uid() or is_admin());
create policy "members request for themselves" on loans for insert
  with check (user_id = auth.uid() and status = 'Pending' and is_member());
-- no update/delete policies: status changes only through the Admin functions above

alter table notifications enable row level security;
create policy "own notifications" on notifications for select using (user_id = auth.uid());
create policy "mark own as read" on notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on notifications from authenticated;
grant update (read_at) on notifications to authenticated;   -- users can only set read_at

alter table ebook_reads enable row level security;
create policy "own reading history" on ebook_reads for all using (user_id = auth.uid()) with check (user_id = auth.uid() and is_member());

alter table school_calendar enable row level security;
create policy "anyone signed in can read" on school_calendar for select to authenticated using (true);
create policy "admin adds" on school_calendar for insert with check (is_admin());
create policy "admin edits" on school_calendar for update using (is_admin()) with check (is_admin());
create policy "admin deletes" on school_calendar for delete using (is_admin());

alter table ebooks enable row level security;
create policy "members and admin see the list" on ebooks for select using (is_member() or is_admin());
create policy "admin manages e-books" on ebooks for all using (is_admin()) with check (is_admin());
```

## Proprietary e-book files

1. Create a Storage bucket named `ebooks` with **Public: off**. Add **no** read policy on `storage.objects` for users.
2. Deploy an Edge Function `ebook-url` that:
   - reads the caller's session (JWT) and loads their profile,
   - allows only Active Students, Faculty and the Admin,
   - creates a signed link to the file that expires in 60 seconds (`createSignedUrl(path, 60)`),
   - records the access (who, which e-book, when).
3. The React reader downloads the file through that link into memory and draws it with PDF.js, as it does now. The link is never shown as a clickable URL.
4. Keep the current protections: no download or print button, no text layer, right-click and Ctrl+P / Ctrl+S blocked, name watermark.

**Honest limit:** anyone who can see a page can photograph or screenshot it. The watermark and access records discourage sharing; they cannot prevent it.

## Scheduled due reminders

```sql
create extension if not exists pg_cron;

create or replace function create_due_reminders() returns void language sql security definer set search_path = public as $$
  insert into notifications (user_id, loan_id, type, title, message)
    select l.user_id, l.id, 'overdue', 'Book overdue', 'Please return "' || b.title || '" to the library as soon as possible.'
    from loans l join books b on b.id = l.book_id
    where l.status = 'Released' and l.due_at <= now()
  on conflict do nothing;
  insert into notifications (user_id, loan_id, type, title, message)
    select l.user_id, l.id, 'due_today', 'Book due today', '"' || b.title || '" is due today.'
    from loans l join books b on b.id = l.book_id
    where l.status = 'Released' and l.due_at > now()
      and (l.due_at at time zone 'Asia/Manila')::date = (now() at time zone 'Asia/Manila')::date
  on conflict do nothing;
  insert into notifications (user_id, loan_id, type, title, message)
    select l.user_id, l.id, 'due_reminder', 'Due date reminder', '"' || b.title || '" is due within 24 hours.'
    from loans l join books b on b.id = l.book_id
    where l.status = 'Released' and l.due_at > now() and l.due_at - now() <= interval '24 hours'
      and (l.due_at at time zone 'Asia/Manila')::date > (now() at time zone 'Asia/Manila')::date
  on conflict do nothing;
$$;

select cron.schedule('mylibro-due-reminders', '*/15 * * * *', $$select create_due_reminders()$$);
```

## Secrets and environment variables

| Name | Where it goes | Secret? |
|---|---|---|
| `VITE_SUPABASE_URL` | Vercel → Project → Settings → Environment Variables (Production and Preview) | No (public; protected by RLS) |
| `VITE_SUPABASE_ANON_KEY` | Same as above | No (public; protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Edge Function secrets **only** | **Yes**: never in the React code, `.env` committed to Git, or GitHub |

Keep a local `.env` for development (already ignored by `.gitignore`).

## Moving the app from the mock API to the server

The pages already call `api()` and `useLoad()` from `src/api.js`, so the screens do not need to be rewritten.

1. Create the Supabase project; run the SQL above (tables, functions, policies, cron job); create the private `ebooks` bucket.
2. Add the Vercel environment variables, then `npm install @supabase/supabase-js`.
3. Replace `src/mock/mockApi.js` behind `src/api.js` with calls to Supabase (sign-in, table reads, `rpc('release_loan')`, the `ebook-url` function). Keep the same response shapes.
4. Move the sample data into a SQL seed script; create the Admin account in Supabase Auth.
5. Test with two browsers or devices at the same time: request on one, approve and release on the other, then check the borrower's notification.
6. Deploy through a feature branch and pull request, as with every other change.
