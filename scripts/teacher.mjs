import { lessons } from '../src/lessons.ts'
import { conditions, trials, explanation } from '../src/trials.ts'

// Preserve the exact observations captured by the classroom test. Fonts
// resolve from the running local production preview, including in print.
export async function teacherCopy(browser, url, images) {
  const page = await browser.newPage()
  await page.goto(url + '#B2')
  const css = await page.locator('link[rel=stylesheet]').getAttribute('href')
  const prompt = {
    B1: 'Use ideal glass with index 1.5. The entry angle is 0° in both trials. Have a student draw the second normal before estimating the exit angle.',
    B2: 'Keep the F2HT prism at 56° incidence. Compare the magnified screen strips. The slit gives a single wavelength a finite width.',
    B3: 'The second prism is at 0° relative rotation with a 1 mm gap. Compare the colour of the central patch with and without the short wavelengths.',
    B4: 'Track the 660 nm marker. The radius stays fixed around the point opposite the Sun. Subtract the solar elevation to find the height of the crown.',
    B5: 'Count the internal reflections. Each drawing uses the impact parameter for that branch’s stationary angle. The percentages describe a ray, not total sky brightness.',
    B6: 'Use the side port at 495 nm and compare the lower cell with the clear reference above it. The percentages describe a relative signal in a single-scattering model.',
    C1: 'Use the equator at the equinox. The same upper edge appears 34 arcminutes higher in air. The signs show which side of the horizon it lies on.',
    C2: 'Keep latitude and declination at 0°. Count only the upper edge. The 34 arcminute lift near the horizon is a conventional approximation.',
    C3: 'Look down at −5 mrad from 1.5 m above the road. Follow the selected line backwards from the eye. Vertical distances in the diagram are exaggerated.',
    C4: 'Compare the 12 m mark on a ship 8 km away. The observer is 6 m above sea level. Larger positive angles place the mark higher in the view.',
    C5: 'Compare the same six seconds at 25° elevation. The percentage is the standard deviation of brightness divided by its mean.',
    C6: 'Compare the same air at 25° elevation over six seconds. The percentage measures relative fluctuation. A disc averages light from 64 sampled regions.',
    C7: 'Read the direct beam in clean air. Each percentage is the fraction remaining at that wavelength. The sky patch uses its own display gain.',
  }
  const pages = Object.keys(trials)
    .map((id, i) => {
      const l = lessons[id],
        t = trials[id]
      const frames = conditions(id)
        .map(
          (x, j) =>
            '<figure><div><b>' +
            x.letter +
            '</b>' +
            x.name +
            ' · ' +
            x.label +
            '</div><img alt="' +
            l.title +
            ' ' +
            x.letter +
            '" src="' +
            images[id][j] +
            '"><strong>' +
            x.measurement +
            '</strong></figure>',
        )
        .join('')
      return (
        '<section><header><span>Lumina Atelier</span><small>Teacher notes &nbsp; / &nbsp; Wing ' +
        id[0] +
        '</small></header><main><small>' +
        id +
        ' &nbsp; · &nbsp; ' +
        l.room +
        '</small><h1>' +
        l.title +
        '</h1><h2>' +
        t.prompt +
        '</h2><p>' +
        prompt[id] +
        '</p><div class="pair">' +
        frames +
        '</div><aside><small>What to notice</small><h3>' +
        t.choices[t.correct] +
        '</h3><p>' +
        explanation(id) +
        '</p></aside><h4>Hint before the reveal</h4><p>' +
        t.hint +
        '</p><h4>Ask next</h4><p>' +
        l.transfer +
        '</p></main><footer><span>Open ' +
        id +
        ' &nbsp; / &nbsp; Guided question &nbsp; / &nbsp; Test both</span><b>' +
        String(i + 1).padStart(2, '0') +
        ' &nbsp; / &nbsp; 13</b></footer></section>'
      )
    })
    .join('')
  await page.setContent(`<!doctype html><html lang="en"><title>Lumina Atelier · Teacher notes</title><link rel="stylesheet" href="${new URL(css, url)}"><style>
 @page{size:A4;margin:0}
 *{print-color-adjust:exact}
 html,body{font: 15px/1.48 Inter;background:#fffefc;margin:0}
 body>section{display:flex;flex-direction:column;padding:12mm 14mm 10mm;height:296mm;break-after:page}
 body>section:last-child{break-after:auto}
 header,footer{display:flex;align-items:center;justify-content:space-between;height:auto;background:none;padding:0 0 15px}
 header span{font:550 22px Lora;color:#75405b}
 main{padding:25px 0 0;width:100%;max-width:none;display:block}
 h1,h2,h3,h4{text-align:left;margin:0;max-width:none}
 h1{font:550 35px/1.22 Lora;letter-spacing:-.04em;margin:4px 0 20px}
 h2{font:520 22px/1.32 Lora;margin-bottom:10px}
 .pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:22px 0}
 figure{border-radius:13px;overflow:hidden;margin:0;border:1px solid #e6dfda;break-inside:avoid}
 figure div,figure strong{display:block;padding:10px 12px;font-size:13px;font-weight:620}
 figure b{background:#e3f3ef;color:#17666c;padding:4px 7px;border-radius:7px;margin-right:9px}
 figure+figure b{color:#75405b;background:#f4dde4}
 img{width:100%;display:block}
 aside{background:#f9eff0;padding:15px 20px;border-radius:14px}
 h3{font:600 18px Lora;margin:4px 0}
 h4{font-size:15px;color:#17666c;margin:16px 0 3px}
 footer{margin-top:auto;padding:14px 0 0;border-top:1px solid #e6dfda;font-size:13px;color:#65535b}
 @media print{body>section{display:flex!important}}
 </style><body>${pages}</body></html>`)
  await page.evaluate(() => document.fonts.ready)
  const gaps = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll('section'),
      (s) =>
        s.querySelector('footer').getBoundingClientRect().top -
        s.querySelector('main').getBoundingClientRect().bottom,
    ),
  )
  if (Math.min(...gaps) < 1) throw Error('Teacher page overflow ' + gaps)
  await page.pdf({ preferCSSPageSize: true, printBackground: true, path: 'Lumina-Teacher-Notes.pdf' })
  await page.close()
}
