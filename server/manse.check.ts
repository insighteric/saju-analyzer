import { computeManse, manseToPrompt } from "./manse.js";
const base = { calendarType: "solar" as const, isLeapMonth: false, minute: 0, gender: "female" as const, useSolarTime: true, ziHourRule: "joined" as const };
console.log(manseToPrompt(computeManse({ ...base, year: 1988, month: 5, day: 15, hour: 10 })));
console.log("---");
console.log(manseToPrompt(computeManse({ ...base, year: 1962, month: 8, day: 12, calendarType: "lunar", hour: null })));
console.log("---");
const r = computeManse({ ...base, year: 1990, month: 1, day: 1, hour: 23, minute: 50, gender: "male" });
console.log(r.pillars.day.hanja, r.pillars.time?.hanja, r.elements, r.notes);
