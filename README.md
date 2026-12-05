# smslint

SmsLint - check an SMS before it goes out to a customer list

Paste a message and your send settings. SmsLint shows the encoding, how many segments it will bill as, the cost, which characters force the expensive encoding, and who would be messaged during quiet hours.

Messaging platforms live on small details: one smart quote turns a 160-character message into a 70-character one and doubles the bill, a missing opt-out line is a compliance risk, and a 3 a.m. send is a complaint. Paste your message and settings (send time, recipients' time zones, quiet hours, price per segment) and SmsLint reports the encoding, segment count and cost, the characters to fix, and every recipient who would receive it in quiet hours. Runs in your browser.

## Run it

Open `index.html` in a browser. No build step, no server, no dependencies.

## Test it

```
node test.js
```
