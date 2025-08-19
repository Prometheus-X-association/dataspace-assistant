/**
 * Truncate a string
 * @description This function is used to truncate a string to a maximum length
 * @param str
 * @param maxLength
 * @return {string}
 */
export function truncate(str: string, maxLength: number) {
    return str.length > maxLength ? str.slice(0, maxLength) : str;
}