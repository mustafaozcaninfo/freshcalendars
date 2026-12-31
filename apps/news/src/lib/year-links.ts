/** Rewrites the href of every link to an evergreen calendar page through `resolve(path, text)`. */
export function fixYearLinks(html: string, resolve: (path: string, label: string) => string): string {
  return html.replace(
    /(<a\b[^>]*?\bhref=")((?:https:\/\/freshcalendars\.com)?)(\/[a-z-]+-calendars?\.html)("[^>]*>)([\s\S]*?)(?=<\/a>)/g,
    (_, open, origin, path, close, text) => `${open}${origin}${resolve(path, text.replace(/<[^>]+>/g, " "))}${close}${text}`,
  );
}
