// "About these units": what a unit is, where it comes from and where it is used
// today. Keyed by "<unit category>:<unit id>"; units without an entry get no text.
// Facts only: definitions follow the SI brochure and NIST SP 811.

const SQ_FT =
  "A square foot is the area of a square with sides of one foot, exactly 0.09290304 m². It grew out of the English foot and is written sq ft or ft². Homes, offices and flooring are priced by it in the United States, Canada and India, and plots and covered areas in Pakistan.";

export const UNIT_INFO = {
  "length:cm":
    "A centimeter is one hundredth of a meter; the prefix centi means a hundredth. It arrived with the French metric system of the 1790s. Today it is the everyday unit for body height, clothing sizes, school rulers and furniture in most countries.",
  "length:mm":
    "A millimeter is one thousandth of a meter, about the thickness of a bank card. It is part of the metric system and the standard unit on engineering and building drawings. Rainfall, screws, drill bits and camera lenses are also measured in it.",
  "length:m":
    "The meter is the SI base unit of length. France first defined it in the 1790s as a ten-millionth of the distance from the North Pole to the equator; since 1983 it has been the distance light travels in 1/299,792,458 of a second. Rooms, fabric, swimming pools and running tracks are measured in it.",
  "length:km":
    "A kilometer is 1,000 meters, roughly a 10 to 12 minute walk. The prefix kilo comes from the Greek word for thousand. Road signs, maps and car odometers use it in nearly every country; the United States and the United Kingdom are the main exceptions.",
  "length:inch":
    "An inch is one twelfth of a foot, and since 1959 exactly 25.4 mm by international agreement. Its name comes from the Latin uncia, a twelfth part. It is still used for US building work and worldwide for screens, tires and pipe sizes.",
  "length:foot":
    "A foot is 12 inches, exactly 0.3048 m since the 1959 agreement between English-speaking countries. Units based on the human foot go back to ancient Greece and Rome. It is used for height and buildings in the United States and for aircraft altitude almost everywhere.",
  "length:mile":
    "A mile is 5,280 feet, exactly 1.609344 km. The word comes from the Roman mille passus, a thousand double steps, and an English law of 1593 fixed the present number of feet. Road distances in the United States and the United Kingdom are given in miles.",
  "weight:kg":
    "The kilogram is the SI base unit of mass, close to the mass of one liter of water. For 130 years it was defined by a metal cylinder kept near Paris; since 2019 it has been defined through the Planck constant. Food, body weight and freight are weighed in it almost everywhere.",
  "weight:g":
    "A gram is one thousandth of a kilogram, about the mass of a paper clip. It was first defined in the 1790s as the mass of one cubic centimeter of water. Recipes, nutrition labels, medicines and jewelry use it every day.",
  "weight:pound":
    "The pound used here is the avoirdupois pound, exactly 0.45359237 kg and divided into 16 ounces. Its symbol, lb, comes from the Roman libra. Americans use it for body weight, groceries and gym plates, and it remains common in the United Kingdom and Canada.",
  "weight:ounce":
    "An ounce is one sixteenth of a pound, or 28.349523125 g. The name shares its Latin root, uncia, with the inch. It appears on US food packages, postal scales and newborn weights; gold is weighed in the heavier troy ounce instead.",
  "temperature:celsius":
    "On the Celsius scale water freezes at about 0° and boils at about 100° at sea-level pressure. It is named after the Swedish astronomer Anders Celsius, who proposed a 100-step scale in 1742. Weather reports, ovens and thermometers use it in most of the world.",
  "temperature:fahrenheit":
    "On the Fahrenheit scale water freezes at 32° and boils at 212° at sea-level pressure. Daniel Gabriel Fahrenheit, who made early mercury thermometers, introduced it in 1724. The United States still uses it for weather, cooking and body temperature.",
  "volume:us-cup":
    "A US customary cup is half a US pint, or 8 fluid ounces, which makes 236.5882365 ml. It became a kitchen standard when American cookbooks moved to level measures in the late 1800s. US recipes rely on it for flour, sugar, milk and other ingredients.",
  "volume:ml":
    "A milliliter is one thousandth of a liter and takes up exactly one cubic centimeter. It belongs to the metric system that began in France in the 1790s. Medicine doses, drinks, cosmetics and metric measuring jugs are marked in it.",
  "speed:mph":
    "Miles per hour says how many miles are covered in one hour at a steady speed. It became familiar with the railways and then the car. Speed limits and speedometers in the United States and the United Kingdom use it, and so do US weather reports for wind.",
  "speed:km-h":
    "Kilometers per hour gives the distance in kilometers covered in one hour; it is written km/h and sometimes kph. Dividing it by 3.6 gives meters per second, the SI unit. Road signs and speedometers show it in most countries.",
  "pressure:psi":
    "One psi is the pressure of one pound-force acting on one square inch, about 6.895 kPa. It comes from the British and American system of pounds and inches. Tire gauges, air compressors and hydraulic tools in the United States are marked in it.",
  "pressure:bar":
    "One bar is exactly 100,000 pascals, slightly below normal air pressure at sea level. The name comes from the Greek word for weight. It is not an SI unit, but tire labels in Europe, diving gauges, espresso machines and water systems all use it.",
  "pressure:kpa":
    "A kilopascal is 1,000 pascals; the pascal, one newton per square meter, is named after the French scientist Blaise Pascal. Normal sea-level air pressure is 101.325 kPa. Car door stickers, weather services and engineers in metric countries use it.",
  "energy:kj":
    "A kilojoule is 1,000 joules, the SI unit of energy named after the English physicist James Prescott Joule. Lifting 1 kg by 1 m takes about 10 J, so 1 kJ would lift about 100 kg that far. Food labels in Australia, New Zealand and Europe show energy in it.",
  "energy:kcal":
    "A kilocalorie is the energy needed to warm one kilogram of water by about one degree Celsius. This site uses the thermochemical value of exactly 4.184 kJ. It is the \"Calorie\" of diets, food labels and fitness trackers.",
  "time:s":
    "The second is the SI base unit of time. It began as 1/86,400 of a day and has been defined since 1967 by the radiation of the caesium-133 atom. Sports timing, music, physics and computing all depend on it.",
  "time:min":
    "A minute is 60 seconds. Counting in sixties goes back to the Babylonians, and the name comes from the Latin pars minuta prima, the first small part of an hour. Meetings, cooking times, phone calls and timetables are planned in it.",
  "time:h":
    "An hour is 60 minutes, or 3,600 seconds. Ancient Egyptians split day and night into 12 parts each, which gave the 24-hour day. Wages, working time, parking and travel time are usually counted in hours.",
  "data-storage:mb":
    "A megabyte is one million bytes in the decimal system used by storage makers and mobile networks. Some software counts 1,048,576 bytes instead, which is properly called a mebibyte (MiB). Photos, songs and app downloads are often a few megabytes in size.",
  "data-storage:gb":
    "A gigabyte is one billion bytes, or 1,000 megabytes. The prefix giga comes from the Greek word for giant. Phone storage, memory cards and monthly data plans are sold by the gigabyte; Windows counts in gibibytes but labels them GB.",
  "data-storage:tb":
    "A terabyte is one trillion bytes, or 1,000 gigabytes. The prefix tera comes from the Greek word for monster. Hard drives, backup disks and cloud plans are sold in terabytes, and Windows shows a 1 TB drive as about 931 GB because it counts in powers of two.",
  "data-transfer:mbps":
    "Mbps stands for megabits per second, or one million bits each second. Network speeds have been counted in bits since the early days of telegraph and modem lines. Internet plans, Wi-Fi routers and speed tests give their results in it.",
  "data-transfer:mb-s":
    "MB/s stands for megabytes per second. One byte is 8 bits, so 1 MB/s is the same as 8 Mbps. Browsers, download managers, USB sticks and hard drives report their speed this way because files are measured in bytes.",
  "torque:n-m":
    "A newton meter is the turning effect of a force of one newton applied one meter from the pivot. It is the SI unit of torque, named after Isaac Newton. Car manuals, torque wrenches and electric motor data sheets outside the United States use it.",
  "torque:lbf-ft":
    "A pound-force foot is the torque of one pound-force acting one foot from the pivot, about 1.356 N·m. Workshops usually say foot-pounds and write ft-lb. American engine figures, wheel nut settings and torque wrenches are given in it.",
  "zameen:marla":
    "The marla is a traditional land unit of Punjab, one twentieth of a kanal. The revenue marla is 272.25 square feet (30.25 square yards), while many housing schemes sell 250 or 225 sq ft marlas. House plots across Pakistan are advertised in it.",
  "zameen:kanal":
    "A kanal is 20 marla, and eight revenue kanal make one acre. It was fixed for land records when Punjab was surveyed under British rule. Larger house plots, farmhouses and farm land in Punjab, Islamabad and Khyber Pakhtunkhwa are still traded in it.",
  "zameen:sq-ft": SQ_FT,
  "area:sq-ft": SQ_FT,
};

/** [{ unit, text }] for the two units of a pair page that have an entry. */
export function unitInfoFor(page, units) {
  return [page.from, page.to]
    .map((id) => ({ unit: units.find((u) => u.id === id), text: UNIT_INFO[`${page.unitCategory}:${id}`] }))
    .filter((x) => x.unit && x.text);
}
