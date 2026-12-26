# Novara: how to put it online (no coding needed)

You will use three free websites: Supabase (the database), GitHub (stores the code), Vercel (puts it online).

## Step 1. Supabase (the database)
1. Go to https://supabase.com/dashboard and open your project.
2. Left menu: SQL Editor (https://supabase.com/dashboard/project/_/sql/new). Click New query.
3. Open the file `supabase/schema.sql` from this folder, copy everything, paste it in, click Run. It should say Success.
4. Turn OFF email confirmation (you asked for no email code): Authentication > Sign In / Providers > Email > switch off "Confirm email" > Save.
5. Your project address and key are already in the code.

## Step 2. GitHub
1. Go to https://github.com/new, name it `novara`, click Create repository.
2. Click "uploading an existing file".
3. Unzip Novara_App.zip on your computer. Open the unzipped folder and select everything INSIDE it (not the outer folder). Drag it into GitHub. Click Commit changes.

## Step 3. Vercel
1. Go to https://vercel.com/new and sign in with GitHub.
2. Import the `novara` repo. Framework should show Vite. Build command `npm run build`, output `dist`. Click Deploy.
3. In 1 to 2 minutes you get your live link.

## Step 4. Make yourself admin
1. Open your live site, click Sign up, create your account (the email you want as admin).
2. In Supabase SQL Editor run (use your email):
   `update profiles set role='admin' where email='YOUR_EMAIL';`
3. Log out and in again. Go to `YOUR-LINK/#/admin`.

## Step 5. Set up payments
Admin > Payments: paste your own wallet address for each coin, make sure the switch is on, click Save changes. Other methods stay off until you switch them on.

## Step 6. Test everything yourself
Sign up a second test account, Deposit, "I've paid", then in Admin > Deposits click Verify. The test account sees the balance rise with the rocket.

## Honest notes
- If the top of the site shows "Demo mode", Supabase is not connected yet (redo Step 1).
- Copy trading here is simulated: the app tracks amounts and profit/loss from live prices, it does not place real orders on markets. Real brokerage needs licences, KYC/AML checks and a regulated liquidity partner. Get legal advice before taking real people's money.
- The "type the words" check runs in the browser, so it only stops casual bots. Add Cloudflare Turnstile later.
- Admin "View and edit" shows you a user's account and lets you change balances; it does not log in as them.
- Wallet connect supports Phantom in the browser.
- Prices come from CoinGecko and open.er-api.com. If unreachable, sample prices are shown and labelled.
- Demo admin (only when Supabase is not connected): admin@novara.app / admin1234.


## Swaps, withdrawals and profit
- Users can swap any coin they hold into any listed coin at the live price (Swap button).
- Users can withdraw any coin to their own wallet address. The amount is held at once. In Admin > Withdrawals, send the coins from your wallet, then press Mark as sent (or Reject to refund).
- In Admin > Users > View and edit, add profit to a user's copied trade. It is paid into their USDT balance and shows as Profit added on their dashboard.
- If you set up the database before this update, run supabase/update_1.sql once in the Supabase SQL editor.


## Update 4: logos, side menu, Settings, Traders I copy

What changed (no new SQL is needed):
- Real coin logos and flags everywhere (public/coins and public/flags). TON and BONK have no free logo file, so they show a coloured badge. To add one, drop a file named ton.svg or bonk.svg into public/coins and add the coin name to LOGO_COINS in src/lib/assets.js.
- A left menu on laptops (bottom bar on phones): Dashboard, Markets, Find traders, Traders I copy, Deposit, Swap, Withdraw, History, Settings.
- Total balance sits at the top of the dashboard. Markets and Your coins are in neat aligned columns.
- New pages: /#/markets, /#/copying (Traders I copy, with edit amount and stop loss), /#/history, /#/settings (Profile, Security, Preferences, Wallet).
- Notification choices, saved withdrawal addresses and the Day/Night/Match device choice are kept in the browser on that device.

### Payment options and amounts
- Customers only see payment options you have switched on in Admin > Payments. A coin also needs a wallet address before it shows. Anything off or not set up is hidden completely. If nothing is on, the Deposit window says deposits are not open.
- Nobody gets suggested amounts any more. People type the amount to deposit or to copy a trader with.
- Admin > Payments > Amount limits: set a minimum and maximum for deposits and for copy trading (USD). The starting minimum is $50. Put 0 for no minimum and leave the maximum empty for no maximum. Press Save changes.
- These limits are checked in the website. For a hard server-side lock, ask for a database rule.

### Christmas decorations
- A Santa hat on the logo, snow, floating Santa hats, twinkling lights and Santa's sleigh flying across now and then. They sit on every page and never block a tap or click.
- They switch themselves off after 6 January 2027. To change that date, edit FESTIVE_UNTIL in src/config.js (use '' to turn them off straight away).
- Each person can also turn them off in Settings > Preferences > Christmas.

### Period shown next to each trader's gain
- It now says "24 hours" instead of "12 months". Change it any time in Admin > Traders > "Period shown next to each trader's gain" (for example 7 days or 30 days) and press Save period. It updates on the home page, trader list, trader page and Traders I copy.
- This is only the label. Open each trader and set their "Gain over the period (%)" so the number matches the period.
