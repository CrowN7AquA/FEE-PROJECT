export function passwordRules(password) {
    const p = typeof password === 'string' ? password : '';
    return [ ['8–128 characters', p.length >= 8 && p.length <= 128], ['Uppercase letter', /[A-Z]/.test(p)], ['Lowercase letter', /[a-z]/.test(p)], ['Number', /[0-9]/.test(p)], ['Special character', /[^a-zA-Z0-9\s]/.test(p)] ];
}
export const strongPassword = password => passwordRules(password).every(([, passed]) => passed);
export const passwordMessage = 'Use 8–128 characters, an uppercase letter, a lowercase letter, a number and a special character.';
