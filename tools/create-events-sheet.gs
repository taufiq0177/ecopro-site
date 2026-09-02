/**
 * Builds the Ecopro Training Centre activities sheet, the one that drives the
 * "Yang akan datang" section on kebunabi.com.
 *
 * Run this once and it creates the whole sheet: the tab, the headings, the
 * dropdowns and the date format. It exists so the sheet can be rebuilt from
 * scratch if it is ever lost, and so whoever owns the Ecopro Google account can
 * recreate it without depending on anyone else.
 *
 * HOW TO RUN, to build a new sheet
 *   1. Log in to the Google account that should OWN the sheet.
 *   2. Go to script.new
 *   3. Delete whatever is in the editor, paste this file in, save.
 *   4. Press Run, choosing buatHelaianAktivitiEcopro. Approve the permission
 *      prompt (it only touches Sheets).
 *   5. The sheet URL and the tab gid are printed in the Execution log at the
 *      bottom. Both are needed for the next step.
 *
 * HOW TO RUN, to tidy a sheet that already exists
 *   Open the sheet, Extensions > Apps Script, paste this file in, then Run
 *   kemasHelaianSemasa. It applies the same formatting to the active sheet
 *   without creating anything.
 *
 * AFTER RUNNING, one manual step that has no API
 *   File > Share > Publish to web. Choose the Aktiviti tab (NOT "Entire
 *   document") and the format "Comma-separated values (.csv)", then Publish.
 *   Paste the resulting link into index.html, replacing the existing one.
 *   Publishing the single tab rather than the document is what keeps any tab
 *   added later out of public view.
 *
 * THE TAB IS PUBLIC. Anything typed into it can be read by anyone on the
 * internet. Never put a person's name, phone number, address or payment detail
 * in this file.
 *
 * THE POSTER COLUMN holds a link, not a picture. A picture pasted into a cell is
 * not exported by a published sheet and never reaches the website, and neither is
 * =IMAGE(). The link points at a file in the public Drive folder built by
 * tools/create-poster-folder.gs. The website turns a Drive share link into a
 * direct image address itself, so ETC can paste exactly what Drive gives them.
 */

var TAB = 'Aktiviti';

/* A heading may carry a short plain-English description in brackets, and several
   do. The site matches on the part before the bracket, so the description is
   there purely to answer the question ETC would otherwise have to ask. Adding,
   changing or removing one of these descriptions cannot break the site.

   'Link' rather than 'Pautan' because that is the word people actually use. */
var HEADINGS = [
  'Papar',
  'Tajuk (BM)',
  'Tarikh mula',
  'Tarikh tamat',
  'Status',
  'Lokasi',
  'Nota (BM)',
  'Link (ke mana butang kad pergi)',
  'Tajuk (EN)',
  'Nota (EN)',
  'Poster (Google Drive share link)'
];

/* Column widths in pixels, in the same order as HEADINGS. The two note columns
   are wide because that is where the real writing goes, and the two described
   headings are wide enough to read their own description. */
var WIDTHS = [70, 220, 110, 110, 110, 180, 420, 260, 220, 420, 320];

var PILIHAN_PAPAR  = ['Ya', 'Tidak'];
var PILIHAN_STATUS = ['Buka', 'Ditangguh', 'Penuh', 'Batal'];

function buatHelaianAktivitiEcopro() {
  var ss = SpreadsheetApp.create('Kebun Abi - Aktiviti');
  var sheet = ss.getSheets()[0];
  kemasHelaian_(sheet);

  Logger.log('SHEET URL: ' + ss.getUrl());
  Logger.log('TAB GID:   ' + sheet.getSheetId());
  Logger.log('Next: File > Share > Publish to web, the ' + TAB +
             ' tab only, as Comma-separated values (.csv).');
}

function kemasHelaianSemasa() {
  var sheet = SpreadsheetApp.getActiveSheet();
  kemasHelaian_(sheet);
  Logger.log('TAB GID: ' + sheet.getSheetId() +
             '  (renaming a tab does not change its gid, so the published link still works)');
}

function kemasHelaian_(sheet) {
  sheet.setName(TAB);

  /* Only write the headings if they are not already there, so running this
     against the live sheet cannot wipe what ETC has typed. */
  var first = sheet.getRange(1, 1, 1, HEADINGS.length).getValues()[0];
  if (String(first[0]).trim() !== HEADINGS[0]) {
    sheet.getRange(1, 1, 1, HEADINGS.length).setValues([HEADINGS]);
  }

  sheet.getRange(1, 1, 1, HEADINGS.length)
       .setFontWeight('bold')
       .setBackground('#E4E2D3');
  sheet.setFrozenRows(1);

  for (var i = 0; i < WIDTHS.length; i++) {
    sheet.setColumnWidth(i + 1, WIDTHS[i]);
  }

  /* Dates are pinned to the ISO form because a published sheet exports the date
     as it is DISPLAYED, not as it is stored. The website reads both forms, but
     pinning this removes a whole class of confusion. */
  sheet.getRange(2, 3, sheet.getMaxRows() - 1, 2).setNumberFormat('yyyy-mm-dd');

  senaraiPilihan_(sheet, 1, PILIHAN_PAPAR);
  senaraiPilihan_(sheet, 5, PILIHAN_STATUS);

  /* Long notes should wrap rather than run off the side on a phone. */
  sheet.getRange(2, 7, sheet.getMaxRows() - 1, 1).setWrap(true);
  sheet.getRange(2, 10, sheet.getMaxRows() - 1, 1).setWrap(true);
}

function senaraiPilihan_(sheet, col, pilihan) {
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(pilihan, true)
    .setAllowInvalid(true)   /* a typo must never block ETC from saving a row */
    .build();
  sheet.getRange(2, col, sheet.getMaxRows() - 1, 1).setDataValidation(rule);
}
