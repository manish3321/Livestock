# Google Play store listing — Evoqed Farm Management

Paste these into **Play Console → Store presence → Main store listing**.

## App name
Evoqed Farm Management

## Short description (≤ 80 characters)
Farm tasks, milking, breeding, and stock — built for the shed.

## Full description
Evoqed Farm Management helps dairy and mixed farms run daily work without paper piles or forgotten follow-ups.

**In the shed**
• Scan ear-tag QR codes to open the right animal fast  
• Record milk and rounds with offline-friendly sync  
• See what is due in one Inbox, ordered by urgency  

**On the farm**
• Breeding watches, heat and calving follow-ups  
• Health, vaccinations, and milk withhold reminders  
• Inventory, feed, expenses, and revenue in one place  

**For the team**
• Roles for owners, managers, and workers  
• Approvals for sensitive changes  
• Nepali and English on phone and web  

Sign in with the account your farm admin created. Data stays on your farm workspace and syncs when you are online.

Support: evoqedlivestock@gmail.com  
Web: https://evoqedlivestockfarm.vercel.app  
Privacy: https://evoqedlivestockfarm.vercel.app/privacy  
Terms: https://evoqedlivestockfarm.vercel.app/terms

## Category
Business (or Productivity)

## Contact
- Email: evoqedlivestock@gmail.com  
- Website: https://evoqedlivestockfarm.vercel.app  
- Privacy policy: https://evoqedlivestockfarm.vercel.app/privacy

## Content questionnaire quick answers
- Ads: **No**
- Target audience: **18+** (not for children)
- Government app: **No**
- Health (human): **No**
- Login required: **Yes** — provide a Play review test account

## Graphics checklist (what to fill)

### Required
| Field | File / action |
| --- | --- |
| App icon 512×512 | `docs/play-store-assets/app-icon-512.png` |
| Feature graphic 1024×500 | `docs/play-store-assets/feature-graphic-1024x500.png` |
| Phone screenshots (min 2) | Capture from emulator/phone: Inbox, Home, Animal, Scan |

### Skip for now (optional / not this app)
- YouTube video — leave blank
- Foldable screenshots — leave blank
- Desktop / Android XR / spatial video — leave blank

### Tablet screenshots
If Play marks 7″ / 10″ as required, either:
1. **Store presence → Form factors** — keep **Phone** only (preferred for this shed app), or  
2. Upload the same phone screenshots again into the tablet slots (scaled to 1080×1920).

## Capture phone screenshots
On a running Pixel emulator with the app open:
```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
$dir = "C:\Users\razee\Desktop\New folder\Livestock\docs\play-store-assets"
& $adb exec-out screencap -p > "$dir\phone-1.png"
```
Repeat for each screen (rename phone-2.png, etc.). Prefer portrait 1080×1920+.
