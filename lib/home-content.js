// Homepage FAQs (shown below the converters, with FAQPage data). Kept apart
// from app/page.js so tests can read them.
import { SITE_NAME } from "./config.js";
import { convert } from "./convert.js";
import { formatFeetInches, formatResult } from "./engine.js";

const cm = 170;

export const HOME_FAQS = [
  {
    question: `Is ${SITE_NAME} free to use?`,
    answer: "Yes. Every converter, printable chart and website widget is free, with no account and no limit on how often you use it.",
  },
  {
    question: "Do I have to open the right page before I can convert?",
    answer: `No. Type the whole question into the search box, for example “${cm} cm in feet”, and the answer appears as you type: ${formatFeetInches(convert(cm, "cm", "inch", "length"))}.`,
  },
  {
    question: "How exact are the results?",
    answer: `The calculation uses the full factor, and the result is shown with up to 4 decimal places. One mile, for instance, is stored as exactly ${convert(1, "mile", "m", "length")} meters and shown as ${formatResult(convert(1, "mile", "km", "length"))} km.`,
  },
  {
    question: "Why does a marla have more than one size?",
    answer: "The revenue marla is 272.25 square feet, but many housing schemes sell marlas of 250 or 225 square feet. Every land page lets you pick the size, so you can match the one in your papers.",
  },
  {
    question: "Are the currency rates live?",
    answer: "They are mid-market reference rates that the provider publishes once a day, and each currency page shows the time of the last update. Banks and exchange shops add their own margin.",
  },
];
