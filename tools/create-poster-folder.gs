/**
 * Builds the public poster folder for kebunabi.com, the one ETC drops activity
 * posters into so they appear on the website.
 *
 * WHY THIS EXISTS AS A SCRIPT AND NOT AS A FEW CLICKS
 *   Making a Drive folder public is normally two clicks in the sharing dialog.
 *   On the machine this was built on, Brave Shields blocks the resources that
 *   dialog loads, so it hangs on "Loading..." forever and reports nothing. This
 *   script does the same job through the API, and it is kept because it also
 *   documents the exact sharing state the website depends on.
 *
 * WHY THE DRIVE ADVANCED SERVICE AND NOT DriveApp
 *   DriveApp is all or nothing. Calling DriveApp.createFolder demands
 *   "see, edit, create and delete ALL of your Google Drive files", which is far
 *   too much to hand an unverified script on an account holding client work.
 *   Verified on 2026-09-01, the exact refusal being:
 *     "Specified permissions are not sufficient to call DriveApp.createFolder.
 *      Required permissions: https://www.googleapis.com/auth/drive"
 *   The advanced service honours drive.file instead, which limits the script to
 *   the files it created itself and nothing else in the account.
 *
 * HOW TO RUN
 *   1. Log in to the Google account that should OWN the folder.
 *   2. Go to script.new
 *   3. Project settings, tick "Show appsscript.json manifest file in editor".
 *   4. Paste the MANIFEST below into appsscript.json, and this file into Code.gs.
 *   5. Run buatFolderPoster. The folder id is printed in the Execution log.
 *   6. Put that id in README.md and in the instructions given to ETC.
 *
 * MANIFEST, appsscript.json
 *   {
 *     "timeZone": "Asia/Singapore",
 *     "dependencies": {
 *       "enabledAdvancedServices": [
 *         { "userSymbol": "Drive", "serviceId": "drive", "version": "v3" }
 *       ]
 *     },
 *     "exceptionLogging": "STACKDRIVER",
 *     "runtimeVersion": "V8",
 *     "oauthScopes": ["https://www.googleapis.com/auth/drive.file"]
 *   }
 *
 * EVERYTHING IN THIS FOLDER IS PUBLIC. That is the whole point: the website can
 * only show an image the public can fetch. Nothing but posters and photographs
 * meant for the world should ever be put in it.
 */

var NAMA_FOLDER = 'Poster Kebun Abi';
var AKAUN_ETC   = 'ecopronetwork@gmail.com';

function buatFolderPoster() {
  var folder = Drive.Files.create({
    name: NAMA_FOLDER,
    mimeType: 'application/vnd.google-apps.folder'
  });

  /* Readable by anyone with the link. An img tag carries no login, so without
     this the website receives Google's sign-in page instead of an image. */
  Drive.Permissions.create({ role: 'reader', type: 'anyone' }, folder.id);

  /* sendNotificationEmail:false is the reason this is done here rather than in
     the sharing dialog. Adding a collaborator through the browser always emails
     them; the API lets the access be granted quietly. */
  Drive.Permissions.create(
    { role: 'writer', type: 'user', emailAddress: AKAUN_ETC },
    folder.id,
    { sendNotificationEmail: false }
  );

  Logger.log('FOLDER ID  : ' + folder.id);
  Logger.log('FOLDER URL : https://drive.google.com/drive/folders/' + folder.id);
  Logger.log('PERMS      : ' + JSON.stringify(
    Drive.Permissions.list(folder.id, { fields: 'permissions(id,type,role,emailAddress)' })));
  Logger.log('Next: paste a file link from this folder into the Poster column of the sheet.');
}

/**
 * Reads back the sharing state of an existing folder. Use this rather than
 * trusting that a share worked, because the write call returns success whether
 * or not the permission ended up where you think it did.
 */
function semakFolder() {
  var FOLDER_ID = '1-ZIHKE2nq10RHIsp-p_lx6aHth-BN5tX';
  Logger.log(JSON.stringify(
    Drive.Permissions.list(FOLDER_ID, { fields: 'permissions(id,type,role,emailAddress)' }), null, 2));
}
