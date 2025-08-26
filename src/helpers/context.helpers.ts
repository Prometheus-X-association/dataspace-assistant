/**
 * Context texts
 * @description This function is used to get the context texts
 * @param topDocs
 * @return {string}
 */
export const contextTexts = (topDocs: any): string => topDocs
    .map((doc: { pageContent: any; }, i: number) => `Document ${i + 1}:\n${doc.pageContent}`)
    .join("\n\n---\n\n");