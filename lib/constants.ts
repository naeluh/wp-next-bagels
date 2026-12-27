export const CMS_NAME = "Mămălagel's Bagels";
export const DOZEN_NAME = "Baker's Dozen"; // used when dozenName in content/settings.json is empty
// A baker's dozen is 12 picked bagels + 1 from the baker. Setting dozenName to
// e.g. "Dozen" drops the extra bagel from every order listing.
export const bakersBonus = (dozenName?: string | null) =>
  /baker/i.test(dozenName || DOZEN_NAME) ? '+ 1 from the baker' : '';
export const BRUNCH_BAGELS = ['Mamalagel', 'Plain', 'Everything'];
export const BRUNCH_BAGS = {
  small: { bagels: 3, extras: '6 Farm Fresh Eggs, and Microgreens' },
  large: { bagels: 6, extras: '12 Farm Fresh Eggs, and Microgreens' },
};
