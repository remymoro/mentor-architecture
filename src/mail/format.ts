const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const dateTime = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'full',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
});

export const formatPrice = (cents: number) => euros.format(cents / 100);
export const formatDate = (date: Date) => dateTime.format(date);
