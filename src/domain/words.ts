/** Het woord zelf en mogelijke enkelvouden ervan, om op te zoeken. */
export function variants(name: string): string[] {
  const words = name.split(' ')
  const last = words.pop()!
  const forms = [last]
  const add = (form: string) => {
    if (form.length >= 2 && !forms.includes(form)) forms.push(form)
  }
  if (last.endsWith("'s")) add(last.slice(0, -2))
  if (last.endsWith('eren')) add(last.slice(0, -4))
  if (last.endsWith('en')) {
    const stem = last.slice(0, -2)
    // boterhammen -> boterham, bananen -> banaan
    if (/([bdfgklmnprst])\1$/.test(stem)) add(stem.slice(0, -1))
    add(stem.replace(/([^aeiou])([aeou])([bdfgklmnprst])$/, '$1$2$2$3'))
    add(stem)
  }
  if (last.endsWith('s')) add(last.slice(0, -1))
  const result = forms.map((form) => [...words, form].join(' '))
  // Zonder buigings-e: "magere kwark" staat in de database als "Kwark mager".
  if (words.length) {
    // "magere" wordt "mager", maar "rode" wordt "rood": probeer allebei.
    const short = words.map((word) => word.replace(/(..[^aeiou])e$/, '$1').replace(/([bdfgklmnprst])\1$/, '$1'))
    const long = words.map((word) => word.replace(/([^aeiou])([aeou])([bdfgklmnprst])e$/, '$1$2$2$3'))
    for (const plain of [short, long]) result.push(...forms.map((form) => [...plain, form].join(' ')))
  }
  return [...new Set(result)]
}
