const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
export const daysAgo = (t: number) => {
  const d = Math.floor((midnight(Date.now()) - midnight(t)) / 864e5);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 7 ? `${d} days ago` : d < 14 ? 'Last week' : `${Math.round(d / 7)} weeks ago`;
};
