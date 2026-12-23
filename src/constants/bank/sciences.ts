import type { BankTopic } from "./types";

export const sciences: BankTopic[] = [
  {
    slug: "physics",
    topic: "Physics",
    category: "Science",
    blurb: "Motion, energy, waves and electricity",
    keywords: ["physics", "mechanics", "electricity", "waves", "optics", "newton", "energy", "motion"],
    concepts: [
      {
        concept: "Forces and motion",
        note: {
          summary: "A net force changes velocity: F = ma. With no net force, an object keeps its velocity, including zero.",
          example: "A 2 kg trolley pushed with a net 6 N accelerates at 3 m/s².",
          trick: "No net force means no change, not no motion.",
        },
        rows: [
          ["What is the SI unit of force?", ["Newton", "Joule", "Watt", "Pascal"], "One newton accelerates a 1 kg mass at 1 m/s².", "It is named after the scientist with the falling apple."],
          ["A net force of 10 N acts on a 2 kg object. What is its acceleration?", ["5 m/s²", "20 m/s²", "8 m/s²", "0.2 m/s²"], "a = F / m = 10 / 2 = 5 m/s².", "Rearrange F = ma."],
          ["A ball is thrown straight up. What is its acceleration at the highest point, ignoring air resistance?", ["About 9.8 m/s² downward", "Zero", "About 9.8 m/s² upward", "It changes direction there"], "Its velocity is momentarily zero, but gravity still acts, so the acceleration is unchanged.", "Is gravity switched off at the top?"],
          ["A satellite moves to a circular orbit with four times the radius. How does its orbital speed change?", ["It halves", "It doubles", "It falls to a quarter", "It stays the same"], "For a circular orbit v = √(GM/r), so four times the radius gives half the speed.", "Speed depends on one over the square root of radius."],
        ],
      },
      {
        concept: "Energy and heat",
        note: {
          summary: "Energy is conserved: it changes form but is never created or destroyed. Heat flows from hotter to colder objects.",
          example: "A falling ball turns gravitational potential energy (mgh) into kinetic energy (½mv²).",
          trick: "Double the speed, four times the kinetic energy.",
        },
        rows: [
          ["What kind of energy does a moving object have because of its motion?", ["Kinetic energy", "Potential energy", "Chemical energy", "Nuclear energy"], "Kinetic energy is ½mv², so it depends on mass and speed.", "The word comes from the Greek for movement."],
          ["If a car's speed doubles, what happens to its kinetic energy?", ["It becomes four times as large", "It doubles", "It stays the same", "It becomes eight times as large"], "Kinetic energy depends on the square of speed, so 2² = 4.", "Look at the exponent in ½mv²."],
          ["Why does the temperature of water stay constant while it boils at fixed pressure?", ["Energy goes into breaking bonds between molecules", "The heater stops supplying energy", "Water cannot absorb energy at 100 °C", "Heat escapes as fast as it enters"], "This is latent heat: the energy separates molecules into vapour rather than raising their average kinetic energy.", "Where does the energy go if not into temperature?"],
          ["What is the maximum efficiency of a heat engine running between 600 K and 300 K?", ["50%", "100%", "33%", "67%"], "The Carnot limit is 1 − Tc/Th = 1 − 300/600 = 0.5.", "Use the Carnot formula with temperatures in kelvin."],
        ],
      },
      {
        concept: "Waves and light",
        note: {
          summary: "Waves carry energy without carrying matter. Speed equals frequency times wavelength.",
          example: "Light slows down in glass, so it bends at the surface. Its frequency stays the same and its wavelength shrinks.",
          trick: "v = fλ: at a fixed speed, higher frequency means shorter wavelength.",
        },
        rows: [
          ["Which colour of visible light has the longest wavelength?", ["Red", "Violet", "Green", "Blue"], "Red light is around 700 nm; violet is around 400 nm.", "It is on the outer edge of a rainbow."],
          ["A wave has a frequency of 50 Hz and a wavelength of 2 m. What is its speed?", ["100 m/s", "25 m/s", "52 m/s", "48 m/s"], "v = fλ = 50 × 2 = 100 m/s.", "Multiply frequency by wavelength."],
          ["When light passes from air into glass, which property does not change?", ["Frequency", "Speed", "Wavelength", "Direction at an angle"], "The frequency is set by the source. Speed and wavelength both fall in glass.", "Which property is fixed by the source?"],
          ["In a double-slit experiment, what happens to the fringe spacing if the slit separation is halved?", ["It doubles", "It halves", "It stays the same", "It becomes four times as large"], "Fringe spacing is λL/d, so halving d doubles the spacing.", "Spacing is inversely proportional to slit separation."],
        ],
      },
      {
        concept: "Electricity",
        note: {
          summary: "Voltage pushes current through resistance: V = IR. Power is P = VI.",
          example: "A 12 V supply across 4 Ω drives 3 A and delivers 36 W.",
          trick: "Voltage is the water pressure, current is the flow, resistance is the narrow pipe.",
        },
        rows: [
          ["What unit is electric current measured in?", ["Ampere", "Volt", "Ohm", "Watt"], "One ampere is one coulomb of charge passing per second.", "It is often shortened to 'amp'."],
          ["A 12 V battery is connected across a 4 Ω resistor. What current flows?", ["3 A", "48 A", "8 A", "0.33 A"], "I = V / R = 12 / 4 = 3 A.", "Rearrange Ohm's law."],
          ["Two 6 Ω resistors are connected in parallel. What is their combined resistance?", ["3 Ω", "12 Ω", "6 Ω", "36 Ω"], "1/R = 1/6 + 1/6 = 1/3, so R = 3 Ω. Parallel paths always reduce resistance.", "More paths make it easier for current to flow."],
          ["A capacitor is charged, disconnected from its battery, and its plates are pulled apart. What happens to the stored energy?", ["It increases", "It decreases", "It stays the same", "It drops to zero"], "Charge is fixed and capacitance falls, so Q²/2C rises. The extra energy comes from the work done pulling the plates apart.", "With charge fixed, use the form of the energy equation that contains Q."],
        ],
      },
    ],
  },
  {
    slug: "biology",
    topic: "Biology",
    category: "Science",
    blurb: "Cells, genetics, the human body and ecosystems",
    keywords: ["biology", "cells", "genetics", "anatomy", "ecology", "evolution", "human body", "dna", "medicine"],
    concepts: [
      {
        concept: "Cells",
        note: {
          summary: "Cells are the basic unit of life. Eukaryotic cells keep DNA in a nucleus and divide work among organelles.",
          example: "Muscle cells contain many mitochondria because they need a great deal of ATP.",
          trick: "Ribosomes build, mitochondria power, the nucleus plans.",
        },
        rows: [
          ["Which organelle produces most of a cell's ATP?", ["Mitochondrion", "Ribosome", "Nucleus", "Golgi apparatus"], "Mitochondria carry out aerobic respiration, which produces most of the cell's ATP.", "It is often called the powerhouse of the cell."],
          ["Which structure is found in plant cells but not in animal cells?", ["Cell wall", "Cell membrane", "Mitochondrion", "Ribosome"], "Plant cells have a cellulose cell wall outside the membrane. Animal cells have only the membrane.", "It keeps plants rigid."],
          ["A red blood cell is placed in pure water. What happens?", ["It swells and may burst", "It shrinks", "It divides", "Nothing changes"], "Water moves by osmosis into the cell, where solute concentration is higher.", "Which way does water move by osmosis?"],
          ["In which phase of meiosis do homologous chromosomes exchange segments?", ["Prophase I", "Metaphase II", "Anaphase I", "Telophase II"], "Crossing over takes place in prophase I, while homologous chromosomes are paired.", "They must be paired up before they can swap."],
        ],
      },
      {
        concept: "Genetics",
        note: {
          summary: "Genes are DNA sequences that are transcribed to RNA and often translated to protein. Alleles are different versions of a gene.",
          example: "Crossing Bb × Bb gives BB, Bb, Bb, bb: a 3:1 ratio of dominant to recessive appearance.",
          trick: "DNA pairs: Apples in the Tree, Cars in the Garage (A–T, C–G).",
        },
        rows: [
          ["In DNA, which base pairs with adenine?", ["Thymine", "Cytosine", "Guanine", "Uracil"], "In DNA, A pairs with T and C pairs with G. Uracil replaces thymine in RNA.", "Apples in the Tree."],
          ["Two parents are both Bb, where b is recessive. What is the chance that a child is bb?", ["25%", "50%", "75%", "0%"], "The cross gives BB, Bb, Bb and bb in equal shares, so one in four is bb.", "Draw a Punnett square."],
          ["What is produced during transcription?", ["RNA from a DNA template", "Protein from RNA", "DNA from a protein", "Two copies of DNA"], "Transcription copies a gene into RNA. Translation then uses mRNA to build a protein.", "A script is copied before it is translated."],
          ["In a population in Hardy-Weinberg equilibrium, 9% show a recessive trait. What share are carriers?", ["42%", "49%", "21%", "30%"], "q² = 0.09, so q = 0.3 and p = 0.7. Carriers are 2pq = 0.42.", "Find q first, then use 2pq."],
        ],
      },
      {
        concept: "Human body",
        note: {
          summary: "Organ systems cooperate to keep internal conditions stable, which is called homeostasis.",
          example: "After a meal, blood glucose rises, the pancreas releases insulin, and cells take glucose in.",
          trick: "Arteries carry blood Away from the heart.",
        },
        rows: [
          ["Which organ pumps blood around the body?", ["Heart", "Lung", "Liver", "Kidney"], "The heart drives blood through the pulmonary and systemic circuits.", "You can feel it beating."],
          ["Which blood vessels carry blood away from the heart?", ["Arteries", "Veins", "Capillaries", "Venules"], "Arteries carry blood away from the heart. Most carry oxygenated blood; the pulmonary artery is the exception.", "Both words start with the same letter as 'away'."],
          ["Which hormone lowers blood glucose?", ["Insulin", "Glucagon", "Adrenaline", "Cortisol"], "Insulin makes cells take up glucose and the liver store it as glycogen. The other three raise blood glucose.", "It is missing in type 1 diabetes."],
          ["Where in the nephron is most filtered water and glucose reabsorbed?", ["Proximal convoluted tubule", "Glomerulus", "Collecting duct", "Distal convoluted tubule"], "About two thirds of filtered water and normally all glucose are reabsorbed in the proximal tubule.", "It is the first tubule segment after the filter."],
        ],
      },
      {
        concept: "Ecology and evolution",
        note: {
          summary: "Natural selection acts on heritable variation: individuals with helpful traits leave more offspring. Energy shrinks at each step of a food chain.",
          example: "Antibiotics kill susceptible bacteria; the resistant few survive and multiply.",
          trick: "Individuals survive, populations evolve.",
        },
        rows: [
          ["What do plants take in from the air for photosynthesis?", ["Carbon dioxide", "Oxygen", "Nitrogen", "Hydrogen"], "Photosynthesis combines carbon dioxide and water using light energy, releasing oxygen.", "It is the gas we breathe out."],
          ["Roughly how much energy passes from one level of a food chain to the next?", ["About 10%", "About 50%", "About 90%", "Almost none"], "Most energy is lost as heat or used in life processes, which is why food chains are short.", "It is a small, round number."],
          ["What must be true for natural selection to change a trait in a population?", ["The trait varies and is heritable", "Every individual has the trait", "The trait is learned", "The population is very small"], "Selection needs variation to act on, and inheritance to pass the result on.", "Could it work if everyone were identical?"],
          ["The wings of bats and the wings of insects have a similar function but separate origins. What are such structures called?", ["Analogous", "Homologous", "Vestigial", "Polymorphic"], "Analogous structures arise by convergent evolution. Homologous structures share a common ancestral origin.", "Same job, different ancestry."],
        ],
      },
    ],
  },
  {
    slug: "mathematics",
    topic: "Mathematics",
    category: "Mathematics",
    blurb: "Algebra, geometry, probability and calculus",
    keywords: ["math", "maths", "mathematics", "algebra", "geometry", "probability", "calculus", "statistics", "trigonometry"],
    concepts: [
      {
        concept: "Algebra",
        note: {
          summary: "Algebra keeps both sides of an equation balanced: whatever you do to one side, do to the other.",
          example: "x² − 5x + 6 = 0 factors as (x − 2)(x − 3), so x is 2 or 3.",
          trick: "For x² + bx + c, the roots add to −b and multiply to c.",
        },
        rows: [
          ["If 3x + 5 = 20, what is x?", ["5", "15", "8", "25"], "Subtract 5 to get 3x = 15, then divide by 3.", "Undo the addition first."],
          ["What are the solutions of x² − 5x + 6 = 0?", ["2 and 3", "−2 and −3", "1 and 6", "−1 and 6"], "It factors as (x − 2)(x − 3) = 0.", "Find two numbers that multiply to 6 and add to 5."],
          ["For which value of k does x² + kx + 9 = 0 have exactly one real solution, with k > 0?", ["6", "3", "9", "18"], "One solution means the discriminant is zero: k² − 36 = 0, so k = 6.", "Set the discriminant to zero."],
          ["If log₂(x) + log₂(x − 2) = 3, what is x?", ["4", "−2", "8", "5"], "Combine to x(x − 2) = 8, so x² − 2x − 8 = 0 and x = 4 or −2. Only 4 keeps the logarithms defined.", "Combine the logs, then check which root is allowed."],
        ],
      },
      {
        concept: "Geometry",
        note: {
          summary: "Geometry relates lengths, angles and areas. In a right triangle, a² + b² = c².",
          example: "A 3 m by 4 m room has a diagonal of 5 m.",
          trick: "Scale lengths by k and areas scale by k², volumes by k³.",
        },
        rows: [
          ["What do the interior angles of a triangle add up to?", ["180°", "90°", "360°", "270°"], "In flat geometry, the three interior angles always add to 180°.", "It is the same as a straight line."],
          ["A right triangle has legs of 6 and 8. How long is the hypotenuse?", ["10", "14", "12", "48"], "√(36 + 64) = √100 = 10.", "It is a scaled 3-4-5 triangle."],
          ["What is each interior angle of a regular hexagon?", ["120°", "108°", "135°", "60°"], "The sum is (6 − 2) × 180° = 720°, and 720° / 6 = 120°.", "Split the hexagon into four triangles."],
          ["A sphere's radius grows by 10%. By about how much does its volume grow?", ["33%", "10%", "21%", "30%"], "Volume scales with the cube of radius: 1.1³ = 1.331, a rise of 33.1%.", "Cube the scale factor."],
        ],
      },
      {
        concept: "Probability",
        note: {
          summary: "Probability is favourable outcomes over all outcomes when they are equally likely. Independent events multiply.",
          example: "At least one six in two rolls: 1 − (5/6)² = 11/36.",
          trick: "For 'at least one', work out 'none' and subtract from 1.",
        },
        rows: [
          ["A fair coin is tossed once. What is the probability of heads?", ["1/2", "1/4", "1/3", "1"], "There are two equally likely outcomes and one is heads.", "Count the possible outcomes."],
          ["Two fair dice are rolled. What is the probability that the total is 7?", ["1/6", "1/12", "7/36", "1/7"], "Six of the 36 outcomes add to 7, so the probability is 6/36 = 1/6.", "List the pairs that add to 7."],
          ["What is the probability of at least one head in three fair coin tosses?", ["7/8", "3/8", "1/2", "3/4"], "The chance of no heads is (1/2)³ = 1/8, so at least one head has probability 7/8.", "Work out the chance of no heads."],
          ["A disease affects 1% of people. A test catches 90% of cases and has a 9% false positive rate. If you test positive, what is the approximate chance that you are ill?", ["9%", "90%", "50%", "1%"], "Per 1000 people: 9 true positives and about 89 false positives. 9 / 98 ≈ 9%.", "Imagine testing 1000 people and count the positives."],
        ],
      },
      {
        concept: "Calculus",
        note: {
          summary: "A derivative is a rate of change; an integral is an accumulated total. The fundamental theorem says they undo each other.",
          example: "If position is t², speed is 2t: at t = 3 you are moving at 6 units per second.",
          trick: "Power rule: bring the power down, then reduce it by one.",
        },
        rows: [
          ["What does a derivative measure?", ["Rate of change", "Total area", "Average value", "Maximum height"], "The derivative gives the slope of a function at each point, which is its instantaneous rate of change.", "Think of a speedometer."],
          ["What is the derivative of x³?", ["3x²", "x²", "3x", "x⁴/4"], "By the power rule, d/dx xⁿ = n·xⁿ⁻¹.", "Bring the power down and reduce it by one."],
          ["What is the limit of sin(x)/x as x approaches 0, with x in radians?", ["1", "0", "Infinity", "It does not exist"], "Near zero sin(x) ≈ x, so the ratio tends to 1.", "How does sin(x) compare with x for tiny angles?"],
          ["What is the integral of x·eˣ with respect to x?", ["(x − 1)eˣ + C", "x²eˣ/2 + C", "(x + 1)eˣ + C", "xeˣ + C"], "Integrating by parts with u = x gives xeˣ − ∫eˣ dx = (x − 1)eˣ + C. Differentiate to check.", "Use integration by parts, then check by differentiating."],
        ],
      },
    ],
  },
];
