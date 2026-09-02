/**
 * Builds the Ecopro Training Centre activity registration form.
 *
 * This is NOT the course booking form. That one asks which course you want and
 * what date would suit you. An activity announced on kebunabi.com already has a
 * fixed date, so asking again is noise. The two are kept apart so their answers
 * never land in the same pile.
 *
 * HOW TO RUN
 *   1. Log in to the Google account that should OWN the form. That is
 *      ecopronetwork@gmail.com, not a personal account. The form lands in the
 *      Drive of whoever runs it, so running it as Ecopro means Ecopro owns the
 *      registrations from day one, with no handover to remember later.
 *
 *      RUN AS ANYONE ELSE AND YOU TAKE ON A DEBT. The script shares both the
 *      form and its answers to ETC as an editor, so they can see and use
 *      everything immediately, but ETC's registrants are members of the public
 *      and their names and phone numbers then sit in a personal Drive until
 *      ownership is transferred. The script says so in the log when it happens.
 *      On 2026-09-02 it was run this way on purpose, because the Ecopro login
 *      was not to hand and the alternative was shipping nothing.
 *   2. Go to script.new
 *   3. Delete whatever is in the editor, paste this file in, save.
 *   4. Press Run. Approve the permission prompt.
 *   5. Read the Execution log at the bottom. It prints three URLs and the one
 *      value the website needs.
 *
 * WHAT THE WEBSITE NEEDS
 *   index.html carries two constants near the top of the activities script:
 *
 *     var FORM     = '';   // the LIVE URL printed below
 *     var FORM_ACT = '';   // the entry id of the Aktiviti question
 *
 *   Left blank, the Tempah button falls back to a WhatsApp message, which is
 *   what it did before this form existed. Filled in, the button opens this form
 *   with the activity and its dates already written into the first question.
 *   That prefill is the entire point: without it a registration arrives saying
 *   nothing about which event it is for, and with several activities running at
 *   once nobody can tell them apart afterwards.
 *
 *   The entry id is not printed by Apps Script. Read it from the live form:
 *   open the LIVE URL, view source, and search for "entry.". Or fetch the page
 *   and read FB_PUBLIC_LOAD_DATA_, which is what the site's own tooling does.
 *
 * WHY THE ANSWERS GET THEIR OWN SPREADSHEET
 *   The activities sheet has a tab PUBLISHED TO THE PUBLIC WEB. Registrations
 *   carry names and phone numbers. Putting both in one file means a single wrong
 *   click on "publish entire document" exposes every registrant. So this script
 *   creates a separate spreadsheet and points the form at it deliberately,
 *   rather than leaving it to whoever clicks "Link to Sheets" later.
 *
 * Content note: nothing here invents a fact about the centre. There is no fee,
 * no capacity and no minimum group size on this form, because activities differ
 * and none of those numbers have been sourced from ETC. Sakiinah puts the real
 * details in the Nota column of the activities sheet, where they show on the card.
 */

var AKAUN_ETC     = 'ecopronetwork@gmail.com';
var NAMA_BORANG   = 'Pendaftaran Aktiviti - Ecopro Training Centre';
var NAMA_JAWAPAN  = 'Pendaftaran Aktiviti (jawapan)';
var TAJUK_AKTIVITI = 'Aktiviti';

function buatBorangAktiviti() {
  var form = FormApp.create(NAMA_BORANG);

  form.setDescription(
    'Borang ini untuk mendaftar bagi satu aktiviti yang diumumkan di kebunabi.com.\n' +
    'Use this form to register for an activity announced on kebunabi.com.\n\n' +
    'Nama aktiviti sudah diisi untuk anda. Sila jangan ubah.\n' +
    'The activity name is filled in for you. Please leave it as it is.'
  );

  form.setCollectEmail(false);
  form.setConfirmationMessage(
    'Terima kasih. Pendaftaran anda sudah diterima dan kami akan hubungi anda ' +
    'melalui WhatsApp untuk sahkan.\n\n' +
    'Thank you. Your registration has been received and we will confirm on WhatsApp.'
  );

  /* First question on purpose. It is the one the website fills in, so it should be
     the first thing the visitor sees confirming which activity they are signing up
     for. A short text item, because a dropdown would have to be edited every time
     ETC announces something new, and it would be edited in a second place. */
  form.addTextItem()
      .setTitle(TAJUK_AKTIVITI)
      .setHelpText('Diisi automatik dari laman web. Sila jangan ubah. ' +
                   'Filled in automatically from the website, please leave it.')
      .setRequired(true);

  form.addTextItem()
      .setTitle('Nama penuh / Full name')
      .setRequired(true);

  form.addTextItem()
      .setTitle('Nombor WhatsApp')
      .setHelpText('Contoh: 012-345 6789')
      .setRequired(true);

  form.addTextItem()
      .setTitle('E-mel / Email')
      .setHelpText('Pilihan. Optional.')
      .setRequired(false);

  /* A number, so the summary can add them up. No range: a capacity would be a fact
     about the centre, and no activity capacity has been sourced from ETC. */
  var nomborSah = FormApp.createTextValidation()
      .setHelpText('Masukkan angka, contohnya 2.')
      .requireNumberGreaterThan(0)
      .build();

  form.addTextItem()
      .setTitle('Bilangan peserta / Number of people')
      .setHelpText('Termasuk anda sendiri. Including yourself.')
      .setValidation(nomborSah)
      .setRequired(true);

  form.addParagraphTextItem()
      .setTitle('Soalan atau permintaan khas / Questions or special requests')
      .setRequired(false);

  // Its own file, never the published activities sheet. See the header comment.
  var ss = SpreadsheetApp.create(NAMA_JAWAPAN);

  /* Note which sheets existed BEFORE the form was linked, so the response sheet can be
     identified as the one that appeared rather than guessed at. A new spreadsheet arrives
     carrying an empty default sheet, and picking the wrong one of the two would leave the
     summary quietly counting an empty range for ever. Google also names the response sheet
     in the account's own language, so its name cannot be hard coded either. */
  var sebelum = ss.getSheets().map(function(sh){ return sh.getName(); });

  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  SpreadsheetApp.flush();

  var jawapan = null, sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (sebelum.indexOf(sheets[i].getName()) < 0) { jawapan = sheets[i]; break; }
  }
  if (!jawapan) throw new Error('the form was linked but no new sheet appeared, so the ' +
                                'summary cannot be pointed at the right place');

  // the empty default sheet is clutter in a file ETC will open, and it is what the summary
  // would have latched onto by mistake
  sebelum.forEach(function(nama){
    var sh = ss.getSheetByName(nama);
    if (sh && sh.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sh);
  });

  var ringkasan = buatRingkasan(ss.getId(), jawapan.getName());

  /* addEditor rather than the sharing dialog, because addEditor does not send a
     notification email and nothing here should mail anybody. Read back rather
     than trusting the call: a share that silently did nothing looks identical to
     one that worked. */
  var pemilik = Session.getEffectiveUser().getEmail();
  if (pemilik !== AKAUN_ETC) {
    form.addEditor(AKAUN_ETC);
    ss.addEditor(AKAUN_ETC);
    Logger.log('WARNING: this ran as ' + pemilik + ', not ' + AKAUN_ETC + '.');
    Logger.log('WARNING: ETC can edit both, but ' + pemilik + ' still OWNS the ' +
               'registrations. Transfer ownership of the form AND the answers ' +
               'spreadsheet to ' + AKAUN_ETC + ' when that login is to hand.');
  }
  Logger.log('form editors now: ' + form.getEditors().map(function(u){ return u.getEmail(); }).join(', '));
  Logger.log('answers editors now: ' + ss.getEditors().map(function(u){ return u.getEmail(); }).join(', '));

  Logger.log('LIVE URL, this is the FORM value for index.html: ' + form.getPublishedUrl());
  Logger.log('EDIT URL, keep this one private: ' + form.getEditUrl());
  Logger.log('ANSWERS SPREADSHEET: ' + ss.getUrl());
  Logger.log('Summary tab: ' + ringkasan);
  Logger.log('Now read the entry id of the "' + TAJUK_AKTIVITI +
             '" question from the LIVE URL and put it in FORM_ACT.');
}

/**
 * Adds the Ringkasan tab: one row per activity, with how many registrations it
 * has and how many people that adds up to. A formula rather than a script, so it
 * keeps itself current with no trigger to break and nothing to run again.
 *
 * Pass the spreadsheet id and the response sheet's name. Run on its own with just
 * the id and it will work it out, but only if exactly one sheet looks like the
 * responses, and it throws rather than guessing wrong.
 */
function buatRingkasan(idHamparan, namaJawapan) {
  var ss = SpreadsheetApp.openById(idHamparan);

  /* The caller passes the response sheet's real name, because it is the only place that can
     know it for certain. Falling back to a guess here is what would make this fail silently,
     so a missing sheet is an error rather than a shrug. */
  var jawapan = namaJawapan ? ss.getSheetByName(namaJawapan) : null;
  if (!jawapan) {
    var kandidat = ss.getSheets().filter(function(sh){
      return sh.getName() !== 'Ringkasan' && String(sh.getRange('A1').getValue()).length > 0;
    });
    if (kandidat.length !== 1) {
      throw new Error('cannot tell which sheet holds the responses, found ' + kandidat.length +
                      '. Pass its name: buatRingkasan(id, name)');
    }
    jawapan = kandidat[0];
  }

  var lama = ss.getSheetByName('Ringkasan');
  if (lama) ss.deleteSheet(lama);
  var r = ss.insertSheet('Ringkasan', 0);

  var nama = "'" + jawapan.getName().replace(/'/g, "''") + "'";

  r.getRange('A1').setValue('Pendaftaran mengikut aktiviti');
  r.getRange('A2').setValue(
    'Jadual ini mengira sendiri. Jangan taip di dalamnya. ' +
    'Setiap kali ada pendaftaran baru, ia akan berubah dengan sendirinya.');

  /* Column B of the response sheet is the Aktiviti answer and column F is the
     number of people, because Google writes the timestamp into A and then the
     questions in the order they appear on the form. */
  r.getRange('A4').setFormula(
    '=IFERROR(QUERY(' + nama + '!B2:F, ' +
    '"select B, count(B), sum(F) where B is not null group by B order by count(B) desc ' +
    'label B \'Aktiviti\', count(B) \'Pendaftaran\', sum(F) \'Jumlah orang\'", 0), ' +
    '"Belum ada pendaftaran lagi.")');

  r.setColumnWidth(1, 420);
  r.setColumnWidth(2, 120);
  r.setColumnWidth(3, 120);
  r.getRange('A1').setFontWeight('bold').setFontSize(13);
  r.getRange('A2').setFontColor('#666666').setWrap(true);
  r.setFrozenRows(3);

  return ss.getUrl() + '#gid=' + r.getSheetId();
}
