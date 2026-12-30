export const money = (n) =>
  Number(n).toLocaleString("en-IN", { style: "currency", currency: "INR" });
