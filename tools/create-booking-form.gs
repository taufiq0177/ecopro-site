/**
 * Builds the Ecopro Training Centre course booking form.
 *
 * Run this once and it creates the whole form, questions and all. It exists so the
 * form can be rebuilt from scratch if it is ever lost, and so whoever owns the
 * Ecopro Google account can recreate it without depending on anyone else.
 *
 * HOW TO RUN
 *   1. Log in to the Google account that should OWN the form.
 *   2. Go to script.new
 *   3. Delete whatever is in the editor, paste this file in, save.
 *   4. Press Run. Approve the permission prompt (it only touches Forms and Drive).
 *   5. The two URLs are printed in the Execution log at the bottom.
 *      The "LIVE URL" is the one that goes on the website.
 *
 * The form lands in the Drive of whoever runs it. Running it as Ecopro is the whole
 * point: it means Ecopro owns the bookings from day one, with no ownership handover
 * to remember later.
 *
 * Content note: every field below traces back to Sakiinah's own answers on 2026-07-27
 * (RM75 per person, 2 to 20 people, bookings only, six topics offered). Do not add
 * fields that invent a fact about the centre.
 */
function buatBorangTempahanEcopro() {
  var form = FormApp.create('Tempahan Kursus - Ecopro Training Centre');

  form.setDescription(
    'Isi borang ini untuk menempah kursus di Kebun Abi, Kampung Nesam, Kangar, Perlis.\n' +
    'Fill in this form to book a course at Kebun Abi.\n\n' +
    'Yuran RM75 seorang untuk kelas persendirian, boleh dirunding untuk kumpulan lebih besar.\n' +
    'Kami akan hubungi anda melalui WhatsApp untuk sahkan tarikh.'
  );

  form.setCollectEmail(false);
  form.setConfirmationMessage(
    'Terima kasih. Kami akan hubungi anda melalui WhatsApp dalam masa 1 hingga 2 hari bekerja.\n\n' +
    'Thank you. We will contact you on WhatsApp within 1 to 2 working days.'
  );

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

  form.addMultipleChoiceItem()
      .setTitle('Kursus yang diminati / Course')
      .setChoiceValues([
        'Black Soldier Fly (BSF)',
        'Vermikompos / Vermicomposting',
        'Padi organik / Organic rice',
        'Biochar',
        'Kompos / Composting',
        'Lawatan kebun / Farm tour',
        'Belum pasti / Not sure yet'
      ])
      .setRequired(true);

  // Guard the group size at the form, not in a follow up WhatsApp message.
  var pesertaSah = FormApp.createTextValidation()
      .setHelpText('Masukkan nombor antara 2 dan 20.')
      .requireNumberBetween(2, 20)
      .build();

  form.addTextItem()
      .setTitle('Bilangan peserta / Number of participants')
      .setHelpText('Minimum 2 orang, maksimum 20 orang.')
      .setValidation(pesertaSah)
      .setRequired(true);

  form.addDateItem()
      .setTitle('Tarikh dicadangkan / Preferred date')
      .setHelpText('Kami akan sahkan tarikh sebenar melalui WhatsApp.')
      .setRequired(true);

  form.addParagraphTextItem()
      .setTitle('Soalan atau permintaan khas / Questions or special requests')
      .setRequired(false);

  Logger.log('LIVE URL, this one goes on the website: ' + form.getPublishedUrl());
  Logger.log('EDIT URL, keep this one private: ' + form.getEditUrl());
}
