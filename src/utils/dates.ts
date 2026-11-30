export function localDate(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function offsetDate(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDate(date);
}
export function daysLeft(expiry: string) {
  return expiry
    ? Math.round((Date.parse(expiry) - Date.parse(localDate())) / 86400000)
    : Infinity;
}
export function expiryText(expiry: string) {
  const d = daysLeft(expiry);
  return d === Infinity
    ? "No date"
    : d < 0
      ? "Expired"
      : d === 0
        ? "Due today"
        : d === 1
          ? "1 day left"
          : d + " days left";
}
