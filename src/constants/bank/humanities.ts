import type { BankTopic } from "./types";

export const humanities: BankTopic[] = [
  {
    slug: "world-history",
    topic: "World History",
    category: "History",
    blurb: "Ancient civilizations to the Cold War",
    keywords: ["history", "world war", "ancient", "revolution", "cold war", "empire", "civilization"],
    concepts: [
      {
        concept: "Ancient civilizations",
        note: {
          summary: "Early civilizations grew along rivers, where floods made farming reliable: the Nile, the Tigris and Euphrates, the Indus and the Yellow River.",
          example: "Mohenjo-daro in the Indus Valley had planned streets and drains over 4,000 years ago.",
          trick: "Follow the rivers and you find the first cities.",
        },
        rows: [
          ["Along which river did ancient Egyptian civilization develop?", ["Nile", "Tigris", "Indus", "Danube"], "The Nile's yearly floods left fertile soil that supported Egyptian farming.", "It is the longest river in Africa."],
          ["Which writing system is associated with ancient Mesopotamia?", ["Cuneiform", "Hieroglyphs", "Latin alphabet", "Linear B"], "Cuneiform was pressed into clay tablets with a reed stylus, beginning with the Sumerians.", "Its name means 'wedge-shaped'."],
          ["Which ruler spread Buddhism after the Kalinga War in the 3rd century BCE?", ["Ashoka", "Chandragupta Maurya", "Akbar", "Harsha"], "Ashoka's edicts express remorse for Kalinga and promote dhamma across his empire.", "His edicts were carved on pillars and rocks."],
          ["Which battle in 31 BCE led to Octavian's control of the Roman world?", ["Actium", "Cannae", "Philippi", "Pharsalus"], "Octavian's fleet defeated Antony and Cleopatra at Actium. He became Augustus in 27 BCE.", "It was a naval battle off Greece."],
        ],
      },
      {
        concept: "Revolutions",
        note: {
          summary: "Political revolutions replaced monarchies with new ideas about rights; the Industrial Revolution changed how people worked.",
          example: "The storming of the Bastille on 14 July 1789 became the symbol of the French Revolution.",
          trick: "1776 America, 1789 France, 1917 Russia.",
        },
        rows: [
          ["In which year did the French Revolution begin?", ["1789", "1776", "1815", "1848"], "The Estates-General met in May 1789 and the Bastille fell on 14 July.", "It was 13 years after the American Declaration of Independence."],
          ["In which country did the Industrial Revolution begin?", ["Great Britain", "France", "Germany", "United States"], "It began in Britain in the 18th century, helped by coal, capital and textile inventions.", "Think of early textile mills and steam engines."],
          ["Who led the Bolsheviks to power in Russia in 1917?", ["Vladimir Lenin", "Joseph Stalin", "Leon Trotsky", "Alexander Kerensky"], "Lenin led the party that overthrew Kerensky's Provisional Government in the October Revolution.", "He returned from exile that April."],
          ["Which revolution created the first independent state founded by formerly enslaved people?", ["Haitian Revolution", "Mexican Revolution", "Glorious Revolution", "Venezuelan War of Independence"], "The revolution of 1791 to 1804 ended French rule and slavery in Saint-Domingue, which became Haiti.", "It took place in a French Caribbean colony."],
        ],
      },
      {
        concept: "World wars",
        note: {
          summary: "The First World War (1914 to 1918) was sparked by an assassination amid rival alliances. The Second (1939 to 1945) began with the invasion of Poland.",
          example: "An attack on one country in 1914 pulled in its allies, turning a regional crisis into a world war.",
          trick: "MAIN causes of the First World War: Militarism, Alliances, Imperialism, Nationalism.",
        },
        rows: [
          ["In which year did the Second World War end?", ["1945", "1939", "1918", "1950"], "Germany surrendered in May 1945 and Japan in September 1945.", "It lasted six years from 1939."],
          ["Whose assassination in Sarajevo triggered the First World War?", ["Archduke Franz Ferdinand", "Kaiser Wilhelm II", "Tsar Nicholas II", "King George V"], "The heir to the Austro-Hungarian throne was shot by Gavrilo Princip on 28 June 1914.", "He was heir to the Austro-Hungarian throne."],
          ["Which battle of 1942 to 1943 is often seen as the turning point on the Eastern Front?", ["Stalingrad", "Dunkirk", "Verdun", "El Alamein"], "The German Sixth Army surrendered at Stalingrad in February 1943, after which Germany was largely on the defensive in the east.", "The city stands on the Volga."],
          ["Which 1939 agreement included secret terms dividing Eastern Europe?", ["Molotov-Ribbentrop Pact", "Munich Agreement", "Treaty of Versailles", "Locarno Treaties"], "The Nazi-Soviet non-aggression pact of August 1939 had a secret protocol assigning spheres of influence.", "It is named after two foreign ministers."],
        ],
      },
      {
        concept: "Cold War and independence",
        note: {
          summary: "After 1945 the United States and the Soviet Union competed without direct war, while many colonies became independent.",
          example: "India became independent in 1947; Ghana followed in 1957, the first sub-Saharan colony to break from Britain.",
          trick: "Wall up in 1961, wall down in 1989.",
        },
        rows: [
          ["In which year did India gain independence from British rule?", ["1947", "1950", "1942", "1935"], "India became independent on 15 August 1947. It became a republic in 1950.", "It was two years after the Second World War ended."],
          ["In which year did the Berlin Wall fall?", ["1989", "1991", "1961", "1979"], "The border opened on 9 November 1989. The Soviet Union dissolved two years later.", "It came before the Soviet Union dissolved."],
          ["What was the main purpose of the Marshall Plan?", ["Rebuilding Western European economies", "Dividing Germany into zones", "Creating a joint nuclear force", "Ending colonial rule in Africa"], "From 1948 the United States gave about 13 billion dollars in aid, partly to limit the spread of communism.", "It involved money, not soldiers."],
          ["The 1955 conference of newly independent Asian and African states, a step towards the Non-Aligned Movement, met in which city?", ["Bandung", "Belgrade", "Cairo", "New Delhi"], "Bandung, Indonesia hosted 29 countries in April 1955. The movement's first summit was in Belgrade in 1961.", "The host was Indonesia."],
        ],
      },
    ],
  },
  {
    slug: "world-geography",
    topic: "World Geography",
    category: "Geography",
    blurb: "Countries, landforms, climate and mapping",
    keywords: ["geography", "countries", "capitals", "climate", "maps", "rivers", "mountains", "earth"],
    concepts: [
      {
        concept: "Countries and capitals",
        note: {
          summary: "A capital is the seat of government, which is often not the largest city.",
          example: "Australia's largest city is Sydney, but its capital is Canberra. Türkiye's is Ankara, not Istanbul.",
          trick: "If the famous city seems too obvious, check: Canberra, Ottawa, Ankara, Brasília.",
        },
        rows: [
          ["What is the capital of Japan?", ["Tokyo", "Kyoto", "Osaka", "Seoul"], "Tokyo is Japan's capital. Kyoto was the imperial capital for over a thousand years.", "It is one of the world's largest cities."],
          ["What is the capital of Australia?", ["Canberra", "Sydney", "Melbourne", "Perth"], "Canberra was purpose-built as a compromise between Sydney and Melbourne.", "It is not the largest city."],
          ["Which country has the most neighbouring countries by land, along with Russia?", ["China", "Brazil", "Germany", "India"], "China and Russia each border 14 countries.", "It is in Asia and has a very long land border."],
          ["Which of these countries is doubly landlocked?", ["Uzbekistan", "Mongolia", "Nepal", "Switzerland"], "Uzbekistan is surrounded only by landlocked countries. The other such country is Liechtenstein.", "All of its neighbours are landlocked too."],
        ],
      },
      {
        concept: "Landforms and water",
        note: {
          summary: "Moving plates build mountains and trenches, while water, wind and ice wear the land down.",
          example: "The Himalayas are still rising because the Indian plate is pushing into the Eurasian plate.",
          trick: "Plates push together: mountains. Pull apart: rifts. Slide past: earthquakes.",
        },
        rows: [
          ["Which is the largest ocean on Earth?", ["Pacific", "Atlantic", "Indian", "Arctic"], "The Pacific covers about a third of Earth's surface.", "It lies between Asia and the Americas."],
          ["Which mountain range contains Mount Everest?", ["Himalayas", "Andes", "Alps", "Rockies"], "Everest stands on the border of Nepal and China in the Himalayas.", "It lies north of India."],
          ["What type of plate boundary formed the Himalayas?", ["Convergent, continent to continent", "Divergent, under the ocean", "Transform, sliding sideways", "Convergent, ocean to ocean"], "The Indian and Eurasian continental plates are colliding, folding crust upwards.", "Two landmasses met head-on."],
          ["What is a former river valley that was carved by ice and then flooded by the sea?", ["Fjord", "Estuary", "Atoll", "Delta"], "Fjords are deep, steep-sided glacial valleys drowned by rising sea level, as in Norway.", "Norway is famous for them."],
        ],
      },
      {
        concept: "Climate",
        note: {
          summary: "Climate is the long-term pattern of weather. Latitude, altitude, oceans and winds shape it.",
          example: "London and Calgary lie near the same latitude, but the ocean keeps London's winters much milder.",
          trick: "Climate is what you expect; weather is what you get.",
        },
        rows: [
          ["Which imaginary line divides Earth into the Northern and Southern Hemispheres?", ["Equator", "Prime Meridian", "Tropic of Cancer", "Arctic Circle"], "The Equator lies at 0° latitude, halfway between the poles.", "It lies at 0° latitude."],
          ["What mainly causes Earth's seasons?", ["The tilt of Earth's axis", "Earth's distance from the Sun", "The Moon's gravity", "Changes in solar output"], "The 23.4° tilt changes how directly sunlight falls. Earth is actually closest to the Sun in early January.", "The hemispheres have opposite seasons, so distance cannot be the reason."],
          ["Why is the side of a mountain range facing away from the wind often dry?", ["Air loses moisture rising up the other side", "It gets less sunlight", "Its soil cannot hold water", "Rivers flow away from it"], "This is a rain shadow: air cools and rains on the windward side, then warms and dries as it descends.", "What happens to moist air as it rises?"],
          ["During El Niño, what typically happens to surface water in the eastern tropical Pacific?", ["It becomes warmer than usual", "It becomes colder than usual", "It becomes much saltier", "It flows west faster than usual"], "Trade winds weaken, so warm water spreads east and the upwelling of cold water off South America is reduced.", "Trade winds normally push warm water west. What if they weaken?"],
        ],
      },
      {
        concept: "Maps and coordinates",
        note: {
          summary: "Latitude measures north to south, longitude east to west. Every flat map distorts area, shape, distance or direction.",
          example: "On a Mercator map Greenland looks as large as Africa. Africa is about 14 times larger.",
          trick: "Latitude lines are like ladder rungs: flat, and they take you up.",
        },
        rows: [
          ["What do lines of longitude measure?", ["Position east or west", "Position north or south", "Height above sea level", "Distance from the coast"], "Longitude is measured east or west from the Prime Meridian.", "They run from pole to pole."],
          ["What do closely spaced contour lines on a map show?", ["Steep slopes", "Flat land", "Deep water", "Dense forest"], "Each contour joins points of equal height, so lines close together mean height changes quickly.", "Height changes a lot over a short distance."],
          ["Earth turns 360° in about 24 hours. How many degrees of longitude match one hour of time difference?", ["15°", "24°", "10°", "30°"], "360 / 24 = 15 degrees per hour.", "Divide 360 by 24."],
          ["Which property does the Mercator projection preserve?", ["Local angles", "Area", "Distance from the centre", "Total map scale"], "Mercator is conformal, so compass bearings are straight lines. It greatly exaggerates area near the poles.", "It was designed for navigators following a compass."],
        ],
      },
    ],
  },
  {
    slug: "general-knowledge",
    topic: "General Knowledge",
    category: "General Knowledge",
    blurb: "Space, arts, inventions and everyday science",
    keywords: ["general knowledge", "gk", "trivia", "space", "art", "literature", "inventions", "sport", "music"],
    concepts: [
      {
        concept: "Space",
        note: {
          summary: "Our solar system has eight planets: four rocky, two gas giants and two ice giants.",
          example: "Venus is hotter than Mercury even though it is farther from the Sun, because its thick atmosphere traps heat.",
          trick: "My Very Educated Mother Just Served Us Noodles.",
        },
        rows: [
          ["Which planet is closest to the Sun?", ["Mercury", "Venus", "Earth", "Mars"], "Mercury orbits at about 58 million km from the Sun.", "It is also the smallest planet."],
          ["Which planet is the hottest in the solar system?", ["Venus", "Mercury", "Mars", "Jupiter"], "Venus has a dense carbon dioxide atmosphere with a runaway greenhouse effect, keeping it near 465 °C.", "It is not the one closest to the Sun."],
          ["What does a light-year measure?", ["Distance", "Time", "Brightness", "Speed"], "It is the distance light travels in one year, about 9.46 trillion km.", "The name is misleading."],
          ["What eventually becomes of a star with a mass similar to the Sun?", ["White dwarf", "Black hole", "Neutron star", "Supernova remnant"], "It swells into a red giant, sheds its outer layers and leaves a white dwarf. Much greater mass is needed for a neutron star or black hole.", "It is not massive enough for a dramatic end."],
        ],
      },
      {
        concept: "Arts and literature",
        note: {
          summary: "Works are easier to remember with their period: the Renaissance, Impressionism, Cubism and so on.",
          example: "Monet's 'Impression, Sunrise' gave Impressionism its name.",
          trick: "Impressionists painted the light, Cubists painted the angles.",
        },
        rows: [
          ["Who painted the Mona Lisa?", ["Leonardo da Vinci", "Michelangelo", "Raphael", "Vincent van Gogh"], "Leonardo painted it in the early 16th century. It hangs in the Louvre.", "He also designed flying machines."],
          ["Who wrote 'Romeo and Juliet'?", ["William Shakespeare", "Charles Dickens", "Christopher Marlowe", "Jane Austen"], "Shakespeare wrote the tragedy in the mid-1590s.", "He also wrote Hamlet."],
          ["Who was the first Asian to win the Nobel Prize in Literature?", ["Rabindranath Tagore", "Yasunari Kawabata", "Mo Yan", "Naguib Mahfouz"], "Tagore won in 1913, largely for the English version of Gitanjali.", "The prize was awarded in 1913 to a Bengali poet."],
          ["Which novel opens with the Buendía family's town of Macondo?", ["One Hundred Years of Solitude", "The House of the Spirits", "Love in the Time of Cholera", "Pedro Páramo"], "Gabriel García Márquez's 1967 novel follows seven generations of the family in Macondo.", "It was written by Gabriel García Márquez."],
        ],
      },
      {
        concept: "Inventions and discoveries",
        note: {
          summary: "Many breakthroughs build on earlier work or on noticing something unexpected.",
          example: "Alexander Fleming noticed mould killing bacteria in a forgotten dish, which led to penicillin.",
          trick: "Chance favours the prepared mind.",
        },
        rows: [
          ["Who is credited with patenting the first practical telephone in 1876?", ["Alexander Graham Bell", "Thomas Edison", "Nikola Tesla", "Guglielmo Marconi"], "Bell received US patent 174,465 in March 1876.", "His surname fits the device."],
          ["Who discovered penicillin in 1928?", ["Alexander Fleming", "Louis Pasteur", "Marie Curie", "Joseph Lister"], "Fleming noticed that Penicillium mould stopped bacteria growing on a culture plate.", "He noticed mould in a dish."],
          ["Who proposed the World Wide Web at CERN in 1989?", ["Tim Berners-Lee", "Vint Cerf", "Bill Gates", "Alan Turing"], "Berners-Lee proposed a linked information system. Vint Cerf co-designed TCP/IP, on which the internet runs.", "He is a British computer scientist who worked at CERN."],
          ["Which scientist won Nobel Prizes in two different sciences?", ["Marie Curie", "Albert Einstein", "John Bardeen", "Frederick Sanger"], "Curie won Physics in 1903 and Chemistry in 1911. Bardeen and Sanger won twice in one field.", "Her work was on radioactivity."],
        ],
      },
      {
        concept: "Everyday science",
        note: {
          summary: "Everyday effects often have simple physical or chemical causes.",
          example: "Bread browns because amino acids react with sugars, which is the Maillard reaction.",
          trick: "Ask what is moving: heat, water, or molecules.",
        },
        rows: [
          ["At sea level, at what temperature does pure water boil?", ["100 °C", "90 °C", "120 °C", "80 °C"], "At standard pressure water boils at 100 °C. It boils at a lower temperature at altitude.", "The Celsius scale was built around it."],
          ["Which gas makes up most of Earth's atmosphere?", ["Nitrogen", "Oxygen", "Carbon dioxide", "Argon"], "Air is about 78% nitrogen and 21% oxygen.", "It is not the one we need to breathe."],
          ["Why does salt help melt ice on roads?", ["It lowers the freezing point of water", "It heats the ice directly", "It makes ice denser", "It absorbs all the water"], "Dissolved salt disrupts ice formation, so the mixture stays liquid below 0 °C.", "Think about sea water, which freezes below 0 °C."],
          ["Why is the daytime sky blue rather than violet, although violet light scatters more?", ["Sunlight has less violet and our eyes are less sensitive to it", "Violet light cannot enter the atmosphere", "Oceans reflect blue onto the sky", "Air molecules emit blue light"], "Rayleigh scattering favours short wavelengths, but the solar spectrum, upper-air absorption and eye sensitivity shift what we see towards blue.", "Consider both the source and the observer."],
        ],
      },
    ],
  },
];
