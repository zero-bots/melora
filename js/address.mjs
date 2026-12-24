export const isAddress = (a) => /^0x[0-9a-fA-F]{40}$/.test(String(a).trim());
