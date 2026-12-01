// Cleans up text read from screenshots before it is scanned. Phone screenshots
// pick up status bar text, icons read as symbols, and repeated lines where
// two screenshots overlap. None of that is part of the message.
 
// Lines that are only phone interface text, not part of a message
const INTERFACE_LINE =
  /^(\d{1,2}:\d{2}(\s?[ap]\.?m\.?)?|\d{1,3}\s?%|lte|5g|4g|3g|wi-?fi|delivered|read|sent|imessage|text message|sms\/mms|today(\s+\d{1,2}:\d{2}.*)?|yesterday(\s+\d{1,2}:\d{2}.*)?|(mon|tue|wed|thu|fri|sat|sun)[a-z]*\s+\d{1,2}:\d{2}.*)$/i;
 
function isMostlySymbols(line: string): boolean {
  const letters = (line.match(/[a-z0-9]/gi) || []).length;
  return letters / line.length < 0.5;
}
 
export function cleanOcrText(raw: string): string {
  const seen = new Set<string>();
  const kept: string[] = [];
 
  for (const original of raw.split(/\r?\n/)) {
    const line = original.replace(/\s+/g, " ").trim();
    if (line === "") {
      // Keep one blank line between paragraphs
      if (kept.length > 0 && kept[kept.length - 1] !== "") kept.push("");
      continue;
    }
    // Phone interface text
    if (INTERFACE_LINE.test(line)) continue;
    // Short lines that are mostly symbols are usually icons read as text
    if (line.length < 12 && isMostlySymbols(line)) continue;
    // A single stray character
    if (line.length < 2) continue;
 
    // The same longer line twice is usually two screenshots that overlap
    const key = line.toLowerCase();
    if (line.length >= 8) {
      if (seen.has(key)) continue;
      seen.add(key);
    }
    kept.push(line);
  }
 
  while (kept.length > 0 && kept[kept.length - 1] === "") kept.pop();
  return kept.join("\n");
}
 