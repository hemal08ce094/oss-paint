# Connect the form to your lead sheet

Takes about five minutes, once. You need a Google account. It is free.

1. Go to https://sheets.new and name the file `OSS Leads`.
2. Open **Extensions > Apps Script**. Delete what is there and paste in all of [`Code.gs`](Code.gs). Save.
3. Choose `setup` in the function list at the top and press **Run**. Google asks for permission. The script is your own code, so Google shows an "unverified app" screen: choose **Advanced**, then continue. A `Leads` tab appears in the sheet with its columns.
4. Press **Deploy > New deployment**, choose the type **Web app**, and set:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Press **Deploy** and copy the web app URL. It ends in `/exec`.
6. Paste it into `leadEndpoint` in [`config.js`](../config.js) and push the change.

"Anyone" means anyone can send a lead in. Nobody can read the sheet through it. Keep the sheet itself private and share it only with the people who follow up leads.

## Using the sheet

New leads arrive at the bottom with the status `New`. Work in the first five columns: Status, Assigned to, Follow up on and Notes are yours to fill in. Leave the `Lead ID` column alone, because the script uses it to find the next empty row and to skip duplicates.

For an Excel file, use **File > Download > Microsoft Excel (.xlsx)**. That is a copy from that moment, and new leads keep arriving in the Google Sheet.

## Carts

Someone who sends a cart from a service page gets a row like any other lead, with the `Cart` and `Cart total` columns filled in. If they change the cart later, the script updates those two cells in the same row and leaves your own columns alone. Cart totals use the sample prices on the website, so treat them as a guide to what the person wants, not a price you agreed.

## Changing the script later

After editing `Code.gs` in Apps Script, use **Deploy > Manage deployments > Edit > New version**. The URL stays the same.
