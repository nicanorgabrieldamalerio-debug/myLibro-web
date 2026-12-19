// Sample e-books for the myLibro demo: real, readable multi-page PDFs generated in the app (no file hosting needed).
// The text is original sample content written for myLibro. buildSamplePdf(key) returns a PDF Blob.

/* ---------- the books ---------- */
const AUTHOR = 'myLibro Sample Collection';
export const SAMPLES = {
  physics: {
    title: 'Intro to Physics', subtitle: 'Motion, Forces and Energy', author: AUTHOR, color: [0.12, 0.25, 0.45], seeded: true,
    pages: [
      [{ h: 'Chapter 1: What Is Physics?' },
        { p: 'Physics is the study of matter and energy and of how they interact. It explains why a ball falls, how a jeepney speeds up, why the sky looks blue, and how electricity lights our homes. Physicists observe, measure, and then describe nature with simple rules called laws.' },
        { h2: 'Main branches of physics' },
        { list: ['Mechanics: motion and the forces that cause it', 'Thermodynamics: heat and temperature', 'Waves and sound: vibrations that carry energy', 'Electricity and magnetism: charges, currents and magnets', 'Optics: the behavior of light'] },
        { h2: 'Measuring with SI units' },
        { p: 'Scientists around the world use the International System of Units (SI), so that a measurement means the same thing everywhere.' },
        { table: { head: ['Quantity', 'SI unit', 'Symbol'], rows: [['Length', 'meter', 'm'], ['Mass', 'kilogram', 'kg'], ['Time', 'second', 's'], ['Force', 'newton', 'N'], ['Energy', 'joule', 'J']] } }],
      [{ h: 'Chapter 2: Describing Motion' },
        { p: 'Distance is how far an object travels along its path. Displacement is the straight-line change in position, including its direction. If you walk 5 m to the door and 5 m back, the distance is 10 m but the displacement is zero.' },
        { p: 'Speed tells how fast something moves: speed = distance ÷ time. Velocity is speed in a given direction.' },
        { box: { title: 'Example: average speed', lines: ['A jeepney travels 30 km in 0.5 hour.', 'Average speed = 30 km ÷ 0.5 h = 60 km/h'] } },
        { p: 'Acceleration is how quickly velocity changes: acceleration = change in velocity ÷ time. A tricycle that speeds up from 0 to 10 m/s in 5 s has an acceleration of 2 m/s².' },
        { fig: 'vtgraph', height: 192, caption: 'A straight rising line on a velocity-time graph means steady (constant) acceleration.' }],
      [{ h: "Chapter 3: Newton's Laws of Motion" },
        { p: 'Isaac Newton described three laws that explain how forces change motion. They are still used to design cars, bridges and rockets.' },
        { h2: 'First law: inertia' },
        { p: 'An object at rest stays at rest, and an object in motion keeps moving at the same velocity, unless a net force acts on it. This is why passengers lurch forward when a bus stops suddenly.' },
        { h2: 'Second law: F = m × a' },
        { p: 'The net force on an object equals its mass times its acceleration. The same push gives a light cart a larger acceleration than a heavy one.' },
        { box: { title: 'Example: using F = m × a', lines: ['A 2 kg cart accelerates at 3 m/s².', 'F = m × a = 2 kg × 3 m/s² = 6 N'] } },
        { h2: 'Third law: action and reaction' },
        { p: 'For every action force there is an equal and opposite reaction force. When you push on a wall, the wall pushes back on you just as hard. A rocket pushes gas backward, and the gas pushes the rocket forward.' }],
      [{ h: 'Chapter 4: Forces in Everyday Life' },
        { p: 'A free-body diagram shows every force acting on one object as an arrow. The length of each arrow shows the size of the force, and its direction shows which way the force acts.' },
        { fig: 'fbd', height: 190, caption: 'A box pushed across the floor. The forces left and right do not balance, so the box speeds up.' },
        { list: ['Weight is the pull of gravity: W = m × g, with g = 9.8 m/s² on Earth. A 50 kg student weighs about 490 N.', 'The normal force is the push of a surface. Here it balances the weight, so the box does not move up or down.', 'Friction acts against motion between surfaces in contact.'] },
        { box: { title: 'Net force', lines: ['Right: 10 N push. Left: 4 N friction.', 'Net force = 10 N - 4 N = 6 N to the right, so the box accelerates to the right.'] } }],
      [{ h: 'Chapter 5: Work and Energy' },
        { p: 'Work is done when a force moves an object: work = force × distance. It is measured in joules (J). Pushing a box with 20 N across 3 m does 60 J of work.' },
        { h2: 'Kinetic energy' },
        { p: 'Kinetic energy is the energy of motion: KE = ½ × m × v². A 2 kg ball rolling at 3 m/s has KE = ½ × 2 × 3² = 9 J.' },
        { h2: 'Potential energy' },
        { p: 'Gravitational potential energy is stored energy due to height: PE = m × g × h.' },
        { box: { title: 'Example: climbing the stairs', lines: ['A 50 kg student climbs stairs 3 m high.', 'PE gained = 50 kg × 9.8 m/s² × 3 m = 1,470 J'] } },
        { h2: 'Conservation of energy' },
        { p: 'Energy cannot be created or destroyed; it only changes form. As a ball falls, its potential energy turns into kinetic energy. When it lands, some energy becomes sound and heat.' }],
      [{ h: 'Review Questions' },
        { list: ['1. What is the difference between distance and displacement?', '2. A bicycle travels 12 km in 0.75 h. What is its average speed?', '3. Which of Newton\'s laws explains why you need a seatbelt?', '4. What net force gives a 4 kg box an acceleration of 2 m/s²?', '5. How much potential energy does a 2 kg book gain when lifted 1.5 m?'] },
        { box: { title: 'Answers', lines: ['1. Distance is the path length; displacement is the change in position with direction.', '2. 12 km ÷ 0.75 h = 16 km/h', '3. The first law (inertia)', '4. F = 4 kg × 2 m/s² = 8 N', '5. PE = 2 × 9.8 × 1.5 = 29.4 J'] } },
        { p: 'Great work! Try explaining one of these ideas to a classmate. Teaching is one of the best ways to remember what you learned.' }],
    ],
  },

  algebra: {
    title: 'Basic Algebra', subtitle: 'Expressions and Linear Equations', author: AUTHOR, color: [0.43, 0.08, 0.14], seeded: true,
    pages: [
      [{ h: 'Chapter 1: Variables and Expressions' },
        { p: 'In algebra, a letter such as x or n stands for a number we do not know yet. This letter is called a variable. Algebra lets us write rules and solve problems for any value of the variable.' },
        { p: 'An expression combines numbers, variables and operations, such as 3x + 5. An equation says that two expressions are equal, such as 3x + 5 = 17.' },
        { table: { widths: [0.28, 0.24, 0.48], head: ['Part of 3x + 5', 'Name', 'Meaning'], rows: [['x', 'variable', 'the unknown number'], ['3', 'coefficient', 'the number multiplied by x'], ['5', 'constant', 'a number that does not change'], ['3x and 5', 'terms', 'parts joined by + or -']] } },
        { box: { title: 'Example: evaluating an expression', lines: ['Find the value of 3x + 5 when x = 4.', '3(4) + 5 = 12 + 5 = 17'] } }],
      [{ h: 'Chapter 2: Order of Operations' },
        { p: 'To get the same answer every time, we follow an agreed order of operations, often remembered as GEMDAS:' },
        { list: ['G: Grouping symbols first, such as ( ) and [ ]', 'E: Exponents, such as 5²', 'MD: Multiplication and Division, from left to right', 'AS: Addition and Subtraction, from left to right'] },
        { box: { title: 'Example', cols: [0, 150], lines: ['8 + 2 × (5 - 3)²', ['= 8 + 2 × 2²', '(grouping first)'], ['= 8 + 2 × 4', '(exponent)'], ['= 8 + 8', '(multiplication)'], ['= 16', '(addition)']] } },
        { p: 'A common mistake is to add 8 + 2 first. Multiplication comes before addition, so 2 × 4 must be done first.' }],
      [{ h: 'Chapter 3: Simplifying Expressions' },
        { p: 'Like terms have the same variable raised to the same power, such as 4x and -2x. We combine like terms by adding or subtracting their coefficients.' },
        { box: { title: 'Example: combining like terms', lines: ['4x + 7 - 2x + 3', '= (4x - 2x) + (7 + 3)', '= 2x + 10'] } },
        { h2: 'The distributive property' },
        { p: 'To multiply a number by a sum, multiply it by each term inside the parentheses: a(b + c) = ab + ac.' },
        { box: { title: 'Examples', lines: ['3(x + 4) = 3x + 12', '-2(x - 5) = -2x + 10'] } },
        { p: 'Watch the signs: a negative number outside the parentheses changes the sign of every term inside.' }],
      [{ h: 'Chapter 4: Solving Linear Equations' },
        { p: 'An equation is like a balanced scale. Whatever you do to one side, you must do to the other side to keep it balanced. The goal is to get the variable alone on one side.' },
        { box: { title: 'Example: solve 2x + 3 = 11', cols: [0, 200], lines: [['Subtract 3 from both sides:', '2x = 8'], ['Divide both sides by 2:', 'x = 4'], ['Check:', '2(4) + 3 = 11  (true)']] } },
        { fig: 'numberline', height: 80, caption: 'The solution x = 4 shown on a number line.' },
        { box: { title: 'Example: variables on both sides', cols: [0, 110], lines: ['5x - 4 = 2x + 11', ['Subtract 2x:', '3x - 4 = 11'], ['Add 4:', '3x = 15'], ['Divide by 3:', 'x = 5']] } },
        { p: 'Always check your answer by putting it back into the original equation.' }],
      [{ h: 'Chapter 5: Word Problems' },
        { p: 'To solve a word problem, choose a variable for the unknown, write an equation from the words, solve it, and check that the answer makes sense.' },
        { box: { title: 'Example: school supplies', lines: ['A notebook costs 25 pesos more than a pen. Together they cost 85 pesos.', 'Let p = price of the pen. Then the notebook costs p + 25.', 'p + (p + 25) = 85  ->  2p + 25 = 85  ->  2p = 60  ->  p = 30', 'The pen costs 30 pesos and the notebook costs 55 pesos.'] } },
        { box: { title: 'Example: consecutive numbers', lines: ['Two consecutive whole numbers add up to 45. What are they?', 'Let n be the smaller number: n + (n + 1) = 45  ->  2n = 44  ->  n = 22', 'The numbers are 22 and 23.'] } }],
      [{ h: 'Practice Exercises' },
        { list: ['1. Solve 5x - 7 = 18', '2. Solve 3(x + 2) = 21', '3. Simplify 6a + 2b - a + 4b', '4. Evaluate 2y² - 3 when y = 3', '5. Solve x ÷ 4 + 1 = 6', '6. Solve 7 - 2x = 1'] },
        { box: { title: 'Answers', cols: [0, 130, 260], lines: [['1. x = 5', '2. x = 5', '3. 5a + 6b'], ['4. 15', '5. x = 20', '6. x = 3']] } },
        { p: 'If an answer does not match, check each step: the signs, the order of operations, and whether you did the same thing to both sides.' }],
    ],
  },

  earth: {
    title: 'Earth Science Guide', subtitle: 'Our Planet, Its Rocks and Its Weather', author: AUTHOR, color: [0.09, 0.25, 0.23], seeded: true,
    pages: [
      [{ h: "Chapter 1: Earth's Layers" },
        { p: 'Earth is made of layers, like an egg. We cannot drill to the center, so scientists study earthquake waves to learn what lies deep inside.' },
        { fig: 'layers', height: 210, caption: "Earth's layers (not drawn to scale). Earth's radius is about 6,371 km." },
        { list: ['Crust: the thin, rocky outer layer, about 5 to 70 km thick.', 'Mantle: hot, slowly flowing rock, about 2,900 km thick.', 'Outer core: liquid iron and nickel, about 2,200 km thick.', 'Inner core: solid iron and nickel, with a radius of about 1,220 km and a temperature estimated at over 5,000 degrees Celsius.'] }],
      [{ h: 'Chapter 2: Plate Tectonics' },
        { p: "Earth's outer shell is broken into large pieces called tectonic plates. They move slowly, only a few centimeters each year, about as fast as your fingernails grow." },
        { table: { head: ['Plate boundary', 'Plates move', 'Example'], rows: [['Divergent', 'apart', 'Mid-Atlantic Ridge'], ['Convergent', 'toward each other', 'Himalaya Mountains'], ['Transform', 'past each other', 'San Andreas Fault']] } },
        { h2: 'The Philippines and the Ring of Fire' },
        { p: 'The Philippines lies on the Pacific Ring of Fire, where the Philippine Sea Plate meets the Eurasian Plate. This is why the country has many earthquakes and active volcanoes such as Mayon and Taal. PHIVOLCS monitors earthquakes and volcanoes and issues warnings.' },
        { box: { title: 'Earthquake safety: Duck, Cover and Hold', lines: ['Duck down low, take cover under a sturdy table, and hold on until the shaking stops.', 'Then move calmly to an open area, away from buildings, posts and power lines.'] } }],
      [{ h: 'Chapter 3: Rocks and the Rock Cycle' },
        { p: 'Rocks are grouped by how they form. Over very long periods, one type of rock can change into another. This never-ending process is called the rock cycle.' },
        { list: ['Igneous rocks form when magma or lava cools and hardens. Examples: basalt, granite.', 'Sedimentary rocks form when layers of sand, mud or shells are pressed together. Examples: sandstone, limestone.', 'Metamorphic rocks form when heat and pressure change existing rock. Examples: marble (from limestone), slate (from shale).'] },
        { fig: 'flow', labels: ['Igneous', 'Sedimentary', 'Metamorphic'], subs: ['cooled magma', 'pressed layers', 'heat and pressure'], cycle: 'melting', height: 120, caption: 'The rock cycle: any rock can become any other type over time.' }],
      [{ h: 'Chapter 4: Weather and Climate' },
        { p: 'Weather is the condition of the air at a certain place and time: today may be sunny, rainy or windy. Climate is the average weather of a place over a long time, usually 30 years or more.' },
        { h2: 'Elements of weather' },
        { list: ['Temperature: how hot or cold the air is', 'Humidity: how much water vapor is in the air', 'Air pressure: the weight of the air above us', 'Wind: moving air, with a speed and a direction', 'Precipitation: rain, drizzle or hail'] },
        { p: 'In the Philippines, PAGASA forecasts the weather and issues tropical cyclone wind signals. About 20 tropical cyclones enter the Philippine Area of Responsibility in a typical year, so it is important to listen to official advisories.' }],
      [{ h: 'Chapter 5: The Water Cycle' },
        { p: "Earth's water is always moving between the oceans, the air and the land. The sun's heat powers this cycle." },
        { fig: 'flow', labels: ['Evaporation', 'Condensation', 'Precipitation', 'Collection'], subs: ['water becomes vapor', 'vapor forms clouds', 'rain falls', 'rivers, seas, ground'], cycle: 'and again', height: 120, caption: 'The water cycle repeats again and again.' },
        { list: ['Evaporation: the sun heats water, which rises as vapor.', 'Condensation: vapor cools and forms tiny droplets that make clouds.', 'Precipitation: droplets join and fall as rain.', 'Collection: water gathers in rivers, lakes, seas and underground.', 'Plants also release water vapor from their leaves (transpiration).'] }],
      [{ h: 'Review Questions' },
        { list: ["1. Which layer of the Earth is liquid?", '2. Why does the Philippines have many earthquakes?', '3. How does a sedimentary rock form?', '4. What is the difference between weather and climate?', '5. What happens during condensation?'] },
        { box: { title: 'Answers', lines: ['1. The outer core', '2. It lies where tectonic plates meet, on the Pacific Ring of Fire.', '3. Layers of sediment are pressed and cemented together.', '4. Weather is short-term; climate is the long-term average.', '5. Water vapor cools and forms droplets (clouds).'] } }],
    ],
  },

  guide: {
    title: 'myLibro Library Guide', subtitle: 'How to Borrow, Return and Read', author: AUTHOR, color: [0.36, 0.07, 0.12], seeded: true,
    pages: [
      [{ h: 'Welcome to myLibro' },
        { p: 'myLibro is the library information system of the MSU at Naawan Integrated Developmental School. With it you can find books, send borrowing requests, read e-books, and check your clearance from any computer or phone.' },
        { list: ['Library Catalog: see every title and how many copies are available', 'Clearance and History: your requests, unreturned books and history', 'E-Book: read the digital collection inside myLibro', 'Notifications: the bell at the top right shows every update'] },
        { box: { title: 'Your account', lines: ['Sign up as a Student or Faculty member. Your account stays Pending', 'until the librarian approves it. Then you can sign in with your email.'] } }],
      [{ h: 'Borrowing a Book' },
        { fig: 'flow', labels: ['Request', 'Approve', 'Release', 'Return'], subs: ['you, in the catalog', 'librarian reserves', 'you pick it up', 'back to the desk'], height: 78, caption: 'Every loan follows the same four steps.' },
        { list: ['Open the Library Catalog, choose a book, pick Room-use or Loan-out, and press Send request. Faculty also choose the date they want to borrow the book.', 'The librarian approves your request and reserves a copy for you.', 'When you pick up the book, the librarian releases it to you. Your due date starts now.', 'Return the book to the library desk on or before the due date.'] },
        { p: 'Students may borrow 1 book for overnight use. Faculty may borrow up to 3 Loan-out books per school year.' }],
      [{ h: 'Due Dates' },
        { p: 'Your due date is set when the book is released to you, not when you send the request.' },
        { table: { widths: [0.28, 0.26, 0.46], head: ['Borrower', 'Loan type', 'Due'], rows: [['Student', 'Loan-out', '9:00 AM the next school day'], ['Faculty', 'Loan-out', 'End of the school year, 5:00 PM'], ['Anyone', 'Room-use', '5:00 PM the same day']] } },
        { p: 'If a student due date falls on a Saturday, Sunday, holiday or school closed day, it moves to the next school day at 9:00 AM. Faculty books are due on the last school day of the school year.' },
        { box: { title: 'Student examples', lines: ['Released Friday  ->  due Monday, 9:00 AM', 'Released Thursday, Friday is a holiday  ->  due Monday, 9:00 AM'] } }],
      [{ h: 'Notifications and Clearance' },
        { p: 'The bell at the top right tells you about every step of your loan:' },
        { list: ['Your request was sent, approved or rejected', 'The book was released to you, with its due date', 'A reminder the day before, and on the day it is due', 'A warning if the book is overdue', 'A thank-you when the book is returned'] },
        { p: 'You are cleared when you have no unreturned books. Check Clearance and History before the end of the semester.' }],
      [{ h: 'Reading E-Books' },
        { list: ['Open E-Book in the sidebar.', 'Search by title or author under Available e-books.', 'Select a title. It opens in the reader beside the list.', 'Use Previous and Next, the arrow keys, or type a page number.', 'Your last page is saved, so you can continue later.'] },
        { box: { title: 'Please respect the license', lines: ['Some e-books are only for MSU at Naawan-IDS students and faculty.', 'They are read online only: there is no download or print.', 'Do not share screenshots or copies of protected e-books.'] } },
        { p: 'Your reading history shows the e-books you opened, your last page, and whether you finished them. Only you can see it.' }],
    ],
  },

  study: { // not in the library at start: a ready-to-upload PDF for trying e-Book Management
    title: 'Study Skills Handbook', subtitle: 'Simple Habits for Better Learning', author: AUTHOR, color: [0.29, 0.18, 0.42], seeded: false,
    pages: [
      [{ h: 'Plan Your Week' },
        { p: 'Good study habits start with a plan. Write down your classes, deadlines and exams for the week, then choose short study blocks for each subject.' },
        { list: ['Study a little every day instead of cramming the night before.', 'Put the hardest subject in the time when you feel most awake.', 'Try the Pomodoro method: 25 minutes of focus, then a 5-minute break.', 'Keep your phone away while you study.'] },
        { box: { title: 'Sample study block', cols: [0, 130], lines: [['4:00 to 4:25 PM', 'Algebra practice'], ['4:25 to 4:30 PM', 'Break'], ['4:30 to 4:55 PM', 'Read science chapter']] } }],
      [{ h: 'Active Reading: SQ3R' },
        { p: 'SQ3R is a reading method with five steps. It turns reading into active thinking, which helps you remember more.' },
        { fig: 'flow', labels: ['Survey', 'Question', 'Read', 'Recite', 'Review'], height: 78, caption: 'The five steps of SQ3R.' },
        { list: ['Survey: look at the headings, pictures and summary first.', 'Question: turn each heading into a question.', 'Read: read to answer your questions.', 'Recite: say or write the answers in your own words.', 'Review: go over your notes again after a day or two.'] }],
      [{ h: 'Taking Notes: the Cornell Method' },
        { p: 'Divide your page into three parts. During class, write notes in the large right column. After class, write key words and questions in the left column, and a short summary at the bottom.' },
        { fig: 'cornell', height: 200, caption: 'A Cornell notes page.' },
        { p: 'Later, cover the right column and use the questions on the left to test yourself.' }],
      [{ h: 'Preparing for Exams' },
        { list: ['Spaced practice: review a topic several times over many days.', 'Retrieval practice: close the book and try to recall the answer before checking.', 'Practice with old quizzes and exercises.', 'Sleep well the night before. A rested brain remembers better.', 'Eat a healthy breakfast and arrive early.'] },
        { box: { title: 'Remember', lines: ['Small, steady effort every day beats one long night of cramming.'] } }],
    ],
  },
};

/* ---------- tiny PDF layout engine (standard Helvetica fonts, WinAnsi encoding) ---------- */
const W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015,
  667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333,
  556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const EXTRA = { '•': [0x95, 350], '×': [0xd7, 584], '÷': [0xf7, 584], '²': [0xb2, 333], '½': [0xbd, 834], '’': [0x92, 222], '“': [0x93, 333], '”': [0x94, 333], '–': [0x96, 556], 'é': [0xe9, 556], 'ñ': [0xf1, 556] };
const width = (t, size, bold) => [...t].reduce((s, ch) => s + (EXTRA[ch]?.[1] ?? W[ch.charCodeAt(0) - 32] ?? 556), 0) * size / 1000 * (bold ? 1.07 : 1);
const esc = t => [...t].map(ch => EXTRA[ch] ? `\\${EXTRA[ch][0].toString(8)}` : /[\\()]/.test(ch) ? `\\${ch}` : ch.charCodeAt(0) < 127 && ch.charCodeAt(0) > 31 ? ch : '?').join('');
const wrap = (t, size, max, bold) => {
  const out = []; let line = '';
  for (const word of t.split(' ')) { const next = line ? `${line} ${word}` : word; if (width(next, size, bold) > max && line) { out.push(line); line = word; } else line = next; }
  if (line) out.push(line); return out;
};
const rgb = c => c.map(n => n.toFixed(3)).join(' ');
const BRAND = [0.43, 0.08, 0.14], ACCENT = [0.95, 0.72, 0.02], INK = [0.11, 0.1, 0.09], GRAY = [0.42, 0.4, 0.38], LIGHT = [0.97, 0.95, 0.9];
const FONT = { r: 'F1', b: 'F2', i: 'F3' };
const text = (x, y, t, { size = 11.5, f = 'r', c = INK, align = 'left' } = {}) => {
  const dx = align === 'center' ? -width(t, size, f === 'b') / 2 : align === 'right' ? -width(t, size, f === 'b') : 0;
  if (!t.includes('²')) return `BT /${FONT[f]} ${size} Tf ${rgb(c)} rg ${(x + dx).toFixed(1)} ${y.toFixed(1)} Td (${esc(t)}) Tj ET\n`;
  // the built-in fonts don't reliably have a superscript 2 glyph, so draw a small raised "2" instead
  let s = '', cx = x + dx;
  t.split('²').forEach((part, i) => {
    if (i > 0) { s += `BT /${FONT[f]} ${(size * 0.62).toFixed(2)} Tf ${rgb(c)} rg ${cx.toFixed(1)} ${(y + size * 0.4).toFixed(1)} Td (2) Tj ET\n`; cx += 333 * size / 1000; }
    if (part) { s += `BT /${FONT[f]} ${size} Tf ${rgb(c)} rg ${cx.toFixed(1)} ${y.toFixed(1)} Td (${esc(part)}) Tj ET\n`; cx += width(part, size, f === 'b'); }
  });
  return s;
};
const rect = (x, y, w, h, fill, stroke) => `${fill ? `${rgb(fill)} rg ` : ''}${stroke ? `${rgb(stroke)} RG 1 w ` : ''}${x} ${y} ${w} ${h} re ${fill && stroke ? 'B' : fill ? 'f' : 'S'}\n`;
const line = (x1, y1, x2, y2, c = INK, w = 1) => `${rgb(c)} RG ${w} w ${x1} ${y1} m ${x2} ${y2} l S\n`;
const arrow = (x1, y1, x2, y2, c = INK, w = 1.6) => {
  const a = Math.atan2(y2 - y1, x2 - x1), L = 9, s = 0.45;
  const p1 = [x2 - L * Math.cos(a - s), y2 - L * Math.sin(a - s)], p2 = [x2 - L * Math.cos(a + s), y2 - L * Math.sin(a + s)];
  return line(x1, y1, x2 - 6 * Math.cos(a), y2 - 6 * Math.sin(a), c, w) + `${rgb(c)} rg ${x2} ${y2} m ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} l ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} l f\n`;
};
const circle = (cx, cy, r, fill, stroke) => {
  const k = 0.5523 * r;
  const path = `${cx + r} ${cy} m ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} c ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} c ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} c ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} c`;
  return `${fill ? `${rgb(fill)} rg ` : ''}${stroke ? `${rgb(stroke)} RG 1 w ` : ''}${path} ${fill && stroke ? 'B' : fill ? 'f' : 'S'}\n`;
};

/* figures: (x = left, top = y of the top edge, w = width, b = the block) -> drawing commands */
const FIG = {
  vtgraph: (x, top, w) => {
    const ox = x + 60, oy = top - 140, gw = 300, gh = 120; let s = arrow(ox, oy, ox + gw, oy) + arrow(ox, oy, ox, oy + gh);
    for (let i = 1; i <= 5; i++) s += line(ox + i * 55, oy - 3, ox + i * 55, oy + 3) + text(ox + i * 55, oy - 15, String(i), { size: 9, c: GRAY, align: 'center' });
    for (let i = 1; i <= 4; i++) s += line(ox - 3, oy + i * 25, ox + 3, oy + i * 25) + text(ox - 8, oy + i * 25 - 3, String(i * 2.5), { size: 9, c: GRAY, align: 'right' });
    s += line(ox, oy, ox + 220, oy + 100, BRAND, 2.5) + circle(ox + 220, oy + 100, 3, BRAND);
    s += text(ox + gw / 2, oy - 30, 'Time (s)', { size: 10, c: GRAY, align: 'center' });
    s += `BT /F1 10 Tf ${rgb(GRAY)} rg 0 1 -1 0 ${ox - 34} ${oy + 18} Tm (Velocity \\(m/s\\)) Tj ET\n`;
    return s + text(ox + 230, oy + 104, 'a = 2 m/s²', { size: 10, f: 'b', c: BRAND });
  },
  fbd: (x, top, w) => {
    const cx = x + w / 2, cy = top - 95; let s = rect(cx - 45, cy - 30, 90, 60, LIGHT, INK) + text(cx, cy - 4, 'Box', { size: 11, f: 'b', align: 'center' });
    s += line(cx - 140, cy - 30, cx + 140, cy - 30, GRAY, 1);
    s += arrow(cx + 45, cy, cx + 145, cy, [0.12, 0.4, 0.2]) + text(cx + 150, cy - 4, 'Push 10 N', { size: 10, f: 'b', c: [0.12, 0.4, 0.2] });
    s += arrow(cx - 45, cy, cx - 105, cy, [0.7, 0.15, 0.1]) + text(cx - 110, cy - 4, 'Friction 4 N', { size: 10, f: 'b', c: [0.7, 0.15, 0.1], align: 'right' });
    s += arrow(cx, cy - 30, cx, cy - 85, INK) + text(cx + 8, cy - 78, 'Weight (gravity)', { size: 10 });
    s += arrow(cx, cy + 30, cx, cy + 85, INK) + text(cx + 8, cy + 72, 'Normal force', { size: 10 });
    return s;
  },
  numberline: (x, top, w) => {
    const y = top - 40, x0 = x + 30, step = (w - 60) / 10; let s = arrow(x0 - 10, y, x0 + 10 * step + 14, y) + line(x0 + 10 * step + 14, y, x0 - 16, y, INK, 0);
    for (let i = 0; i <= 10; i++) s += line(x0 + i * step, y - 5, x0 + i * step, y + 5) + text(x0 + i * step, y - 20, String(i), { size: 9.5, c: GRAY, align: 'center' });
    return s + circle(x0 + 4 * step, y, 6, BRAND) + text(x0 + 4 * step, y + 14, 'x = 4', { size: 10.5, f: 'b', c: BRAND, align: 'center' });
  },
  layers: (x, top, w) => {
    const cx = x + 120, cy = top - 105; let s = '';
    [[100, [0.45, 0.32, 0.2], 'Crust'], [94, [0.86, 0.42, 0.16], 'Mantle'], [58, [0.96, 0.66, 0.18], 'Outer core (liquid)'], [30, [0.99, 0.87, 0.35], 'Inner core (solid)']]
      .forEach(([r, c, label], i) => {
        s += circle(cx, cy, r, c);
        const ly = top - 22 - i * 52, lx = x + 250, py = cy + (i === 0 ? 70 : i === 1 ? 40 : i === 2 ? 5 : -15), px = cx + (i === 0 ? 72 : i === 1 ? 60 : i === 2 ? 44 : 12);
        s += line(px, py, lx - 6, ly + 4, GRAY, 0.8) + circle(px, py, 2, INK) + text(lx, ly, label, { size: 11, f: 'b' });
      });
    return s;
  },
  flow: (x, top, w, b) => {
    const n = b.labels.length, gap = 26, bw = Math.min(118, (w - gap * (n - 1)) / n), total = n * bw + (n - 1) * gap, x0 = x + (w - total) / 2, y = top - 58, bh = 44; let s = '';
    b.labels.forEach((l, i) => {
      const bx = x0 + i * (bw + gap);
      s += rect(bx, y, bw, bh, LIGHT, BRAND) + text(bx + bw / 2, y + (b.subs ? 25 : 18), l, { size: n > 4 ? 10 : 11, f: 'b', c: BRAND, align: 'center' });
      if (b.subs) s += text(bx + bw / 2, y + 10, b.subs[i], { size: 8, c: GRAY, align: 'center' });
      if (i < n - 1) s += arrow(bx + bw + 3, y + bh / 2, bx + bw + gap - 3, y + bh / 2, INK, 1.4);
    });
    if (b.cycle) { // return arrow underneath, from the last box back to the first
      const xl = x0 + total - bw / 2, xf = x0 + bw / 2, yb = y - 26;
      s += line(xl, y - 2, xl, yb, GRAY, 1.3) + line(xl, yb, xf, yb, GRAY, 1.3) + arrow(xf, yb, xf, y - 2, GRAY, 1.3) + text((xl + xf) / 2, yb - 13, b.cycle, { size: 9, f: 'i', c: GRAY, align: 'center' });
    }
    return s;
  },
  cornell: (x, top, w) => {
    const x0 = x + 70, pw = w - 140, ph = 180, y0 = top - ph - 5;
    let s = rect(x0, y0, pw, ph, [1, 1, 1], INK) + line(x0 + pw * 0.3, y0 + 45, x0 + pw * 0.3, y0 + ph) + line(x0, y0 + 45, x0 + pw, y0 + 45);
    s += text(x0 + pw * 0.15, y0 + ph - 22, 'Cues', { size: 11, f: 'b', c: BRAND, align: 'center' }) + text(x0 + pw * 0.15, y0 + ph - 38, 'key words,', { size: 9, c: GRAY, align: 'center' }) + text(x0 + pw * 0.15, y0 + ph - 50, 'questions', { size: 9, c: GRAY, align: 'center' });
    s += text(x0 + pw * 0.65, y0 + ph - 22, 'Notes', { size: 11, f: 'b', c: BRAND, align: 'center' }) + text(x0 + pw * 0.65, y0 + ph - 38, 'written during class', { size: 9, c: GRAY, align: 'center' });
    for (let i = 0; i < 5; i++) s += line(x0 + pw * 0.34, y0 + 110 - i * 14, x0 + pw - 14, y0 + 110 - i * 14, [0.8, 0.8, 0.8], 0.8);
    return s + text(x0 + pw / 2, y0 + 26, 'Summary', { size: 11, f: 'b', c: BRAND, align: 'center' }) + text(x0 + pw / 2, y0 + 12, 'a few sentences after class', { size: 9, c: GRAY, align: 'center' });
  },
};

const M = 72, TOP = 712, PW = 612, CW = PW - 2 * M;
function layoutPage(blocks, book, n, total, problems) {
  let s = text(M, 760, book.title, { size: 9, c: GRAY }) + text(PW - M, 760, AUTHOR, { size: 9, c: GRAY, align: 'right' }) + line(M, 752, PW - M, 752, [0.85, 0.83, 0.8], 0.8);
  let y = TOP;
  for (const b of blocks) {
    if (b.h) { s += text(M, y - 14, b.h, { size: 20, f: 'b', c: BRAND }) + rect(M, y - 26, 44, 3, ACCENT); y -= 46; }
    else if (b.h2) { y -= 4; s += text(M, y - 11, b.h2, { size: 13.5, f: 'b' }); y -= 24; }
    else if (b.p) { for (const l of wrap(b.p, 11.5, CW)) { s += text(M, y - 11, l); y -= 16; } y -= 8; }
    else if (b.list) {
      for (const item of b.list) {
        const numbered = /^\d+\./.test(item), lines = wrap(item, 11.5, CW - 16);
        lines.forEach((l, i) => { if (i === 0 && !numbered) s += text(M + 2, y - 11, '•', { c: BRAND, f: 'b' }); s += text(M + (numbered ? 0 : 16), y - 11, l); y -= 16; });
        y -= 3;
      }
      y -= 6;
    } else if (b.box) {
      const lines = b.box.lines.flatMap(l => Array.isArray(l) ? [l] : wrap(l, 11, CW - 30)), h = 30 + lines.length * 15 + 8, cols = b.box.cols || [0];
      s += rect(M, y - h, CW, h, LIGHT) + rect(M, y - h, 4, h, ACCENT) + text(M + 16, y - 19, b.box.title, { size: 11.5, f: 'b', c: BRAND });
      lines.forEach((l, i) => { (Array.isArray(l) ? l : [l]).forEach((cell, j, row) => {
        const room = (j < row.length - 1 ? cols[j + 1] : CW - 30) - cols[j] - 8;
        if (width(cell, 11) > room) problems.push(`page ${n}: example line "${cell}" is too wide`);
        s += text(M + 16 + cols[j], y - 38 - i * 15, cell, { size: 11 });
      }); });
      y -= h + 14;
    } else if (b.table) {
      const fr = b.table.widths || b.table.head.map(() => 1 / b.table.head.length), cx = fr.map((_, i) => M + CW * fr.slice(0, i).reduce((a, v) => a + v, 0)), rh = 22;
      const cell = (t, i, cy, o) => { if (width(t, 10.5, o.f === 'b') > CW * fr[i] - 14) problems.push(`page ${n}: table cell "${t}" is too wide`); return text(cx[i] + 10, cy, t, { size: 10.5, ...o }); };
      s += rect(M, y - rh, CW, rh, BRAND); b.table.head.forEach((t, i) => { s += cell(t, i, y - 15, { f: 'b', c: [1, 1, 1] }); });
      b.table.rows.forEach((r, j) => {
        const ry = y - rh * (j + 2); if (j % 2) s += rect(M, ry, CW, rh, [0.96, 0.96, 0.95]);
        r.forEach((t, i) => { s += cell(t, i, ry + 7, {}); });
      });
      s += rect(M, y - rh * (b.table.rows.length + 1), CW, rh * (b.table.rows.length + 1), null, [0.8, 0.78, 0.75]);
      y -= rh * (b.table.rows.length + 1) + 16;
    } else if (b.fig) {
      s += FIG[b.fig](M, y, CW, b); y -= b.height;
      if (b.caption) { s += text(PW / 2, y - 4, b.caption, { size: 9.5, f: 'i', c: GRAY, align: 'center' }); y -= 22; } else y -= 8;
    }
  }
  if (y < 64) problems.push(`page ${n}: content runs into the footer`);
  s += text(PW / 2, 40, `Page ${n} of ${total}`, { size: 9, c: GRAY, align: 'center' });
  return { stream: s, bottom: y };
}
function coverPage(book, total) {
  let s = rect(0, 330, PW, 462, book.color) + rect(M, 640, 60, 6, ACCENT);
  let y = 590; for (const l of wrap(book.title, 36, CW, true)) { s += text(M, y, l, { size: 36, f: 'b', c: [1, 1, 1] }); y -= 42; }
  s += text(M, y - 6, book.subtitle, { size: 16, c: [1, 1, 1] }) + text(M, 370, 'MSU at Naawan - Integrated Developmental School', { size: 11, c: [0.92, 0.9, 0.88] });
  s += text(M, 290, book.author, { size: 13, f: 'b' }) + text(M, 272, 'Sample e-book written for the myLibro demo', { size: 10, c: GRAY });
  s += text(M, 230, 'Contents', { size: 12, f: 'b', c: BRAND });
  book.pages.forEach((p, i) => { s += text(M, 210 - i * 17, p[0].h, { size: 10.5 }) + text(PW - M, 210 - i * 17, String(i + 2), { size: 10.5, c: GRAY, align: 'right' }); });
  return s + text(PW / 2, 40, `Page 1 of ${total}`, { size: 9, c: GRAY, align: 'center' });
}

/** Lay out a sample book. Returns the PDF text, the page count, and any layout problems found (used by the tests). */
export function samplePdf(key) {
  const book = SAMPLES[key]; if (!book) throw new Error(`Unknown sample e-book: ${key}`);
  const total = book.pages.length + 1, pages = [coverPage(book, total)], bottoms = [], problems = [];
  book.pages.forEach((blocks, i) => { const r = layoutPage(blocks, book, i + 2, total, problems); pages.push(r.stream); bottoms.push(r.bottom); });
  const objs = {
    1: '<< /Type /Catalog /Pages 2 0 R >>',
    3: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    4: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    5: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>',
  };
  const kids = []; let n = 6;
  for (const c of pages) {
    objs[n] = `<< /Length ${c.length} >>\nstream\n${c}endstream`;
    objs[n + 1] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} 792] /Contents ${n} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> >>`;
    kids.push(`${n + 1} 0 R`); n += 2;
  }
  objs[2] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages.length} >>`;
  objs[n] = `<< /Title (${esc(book.title)}) /Author (${esc(book.author)}) /Creator (myLibro) >>`;
  let pdf = '%PDF-1.4\n'; const off = [];
  for (let i = 1; i <= n; i++) { off[i] = pdf.length; pdf += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
  const x = pdf.length;
  pdf += `xref\n0 ${n + 1}\n0000000000 65535 f \n${off.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${n + 1} /Root 1 0 R /Info ${n} 0 R >>\nstartxref\n${x}\n%%EOF`;
  return { pdf, pages: total, bottoms, problems };
}
export const samplePages = key => SAMPLES[key].pages.length + 1;
export const buildSamplePdf = key => new Blob([samplePdf(key).pdf], { type: 'application/pdf' });
export const sampleKeyByTitle = title => Object.keys(SAMPLES).find(k => SAMPLES[k].title === title) || null;
