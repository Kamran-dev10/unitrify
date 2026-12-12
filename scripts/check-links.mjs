// Broken internal links on a running site: npm run check-links -- https://unitrify.com
import { checkLinks } from "../lib/link-check.js";

const { pages, links, problems } = await checkLinks(process.argv[2] ?? "http://localhost:3000");
console.log(`${pages} pages, ${links} internal link targets, ${problems.length} broken`);
for (const p of problems) console.log(`  ${p}`);
process.exitCode = problems.length ? 1 : 0;
