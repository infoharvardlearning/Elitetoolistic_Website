Transact API
Purpose: This API can be used to initiate a transaction and redirect user to Zaakpay Express Checkout Page.

Environment details:

Staging Server: \_https://zaakstaging.zaakpay.com
Live Server: https://api.zaakpay.com
Request Type: POST
Endpoint: /api/paymentTransact/V13

Request Attributes
These Attributes are mentioned in the same order in which Zaakpay Payment Gateway calculates the checksum (Excluding checksum).

Fields DataType Mandatory Description
amount String Y Value should be in paisa. Min Value 100 & Max Value 10000000.
bankid String N For Net Banking, ID of selected bank. e.g. SBI
buyerAddress String N Max length 100 alphanumeric Street address of the buyer. (Part of billing address)
buyerCity String N Max length 30 alphabet, Min length 3. (Part of billing address).
buyerCountry String N Country of the buyer.
buyerEmail String Y Valid email address of the buyer. Should be unique for each user.
couAiId String Optional Valid AiId(Only for BBPS Merchant)
couRefId String Optional Valid RefId(Only for BBPS Merchant)
buyerFirstName String N Max length 30, alphanumeric characters, no special characters or dashes.
buyerLastName String N Max length 30, alphanumeric characters, no special characters or dashes. First name and last name cannot be same. Last Name on card.
buyerPhoneNumber String N Buyer’s landline or mobile phone number, numeric only, no dashes, no spaces. e.g. 123456778
buyerPincode String N Buyer’s pin/zip code. Can have numbers, spaces & hyphens (-) only ( Part of billing address ). e.g. 110092
buyerState String N State of the buyer. (Part of billing address). e.g. Delhi
currency String Y Currency Values defined by Zaakpay. e.g. INR
isAutoRedirect String N Value should be True/False.
isPasskeySupported Boolean Optional true: Merchant opts into Passkey authentication for this payment.
false or omit: Normal 3DS authentication flow.
debitorcredit N Values must be netbanking/wallet/upi
bankid String N Value should be bankid. e.g. SBI
merchantIdentifier String Y Zaakpay’s unique alphanumeric merchant identifier. You can get it from Zaakpay dashboard.
merchantIpAddress String N buyer’s IP address as recorded by your website. e.g. 127.0.0.1
mode String N 1 digit only, Numeric. Value 1 = Domain check, 0=To skip Domain check.
orderId String Y Merchant's unique transaction identifier. Max Length should be 40 and must be unique per website. Note: Orderid should be an alphanumeric value. eg.ZAAK20170421.
product1Description String N Max length 100. Free text, alphanumeric.
product2Description String N Max length 100. Free text, alphanumeric.
product3Description String N Max length 100. Free text, alphanumeric.
product4Description String N Max length 100. Free text, alphanumeric.
productDescription String N Max length 100. Free text, alphanumeric. Text description of what you are selling. Atleast 1 product description is mandatory to show in the bill on payment page. e.g. name of book, name of mobile etc
productInfo JSON N To show Order Details with Offers on Checkout Page. e.g. productInfo= ""customizationField"":""Cashback"", ""listProduct"":[ ""description"":""Apollo Health Insurance"", ""cost"":""Rs.80,000.00"", ""customizationValue"":""Rs.8,123.00"" ], ""terms"":""Cashback will get credited in MobiKwik Wallet"".
purpose String N 1 digit only, Numeric. e.g. Value 0=Service, 1=Goods, 2=Auction, 3=Other
returnUrl String N App Link URL/Redirection URL where the merchant want Zaakpay PG to post the response. For Passkey, the merchant must pass the App Link URL for mobile device only; otherwise, the appropriate Redirection URL must be passed based on the device type.
shipToAddress String N Max length 30, alphanumeric. You may specify this only when buyer’s address is different from shipping address.
shipToCity String N Max length 30, minimum length 3 alphabet. Shipping address city.
shipToCountry String N Shipping address country.
shipToFirstname String N Max length 30, alphanumeric characters, no special characters or dashes.
shipToLastname String N Max length 30, alphanumeric characters, no special characters or dashes.
shipToPhoneNumber String N Shipping address landline or mobile phone number. Numeric only, no dashes,no spaces.
shipToPincode String N Shipping address pin/zip code. Can have Numbers 2-12 digits, Spaces and Hyphens (-)only.
shipToState String N Shipping address state
showMobile String N False:We show the full-fledged version unconditionally. DETECT:We do detection of the user Agent of the browser from which the request is sent & route accordingly. True: Only allowed, if PG represent mobile view. We show the mobile page unconditionally. missing/not sent: Same as DETECT (i.e. We do detection at our end ).
txnDate String N Transaction date in yyyy-mm-dd format. e.g. 1996-04-15
txnType String N Numeric: Zaakpay Checkout will show the tab on the payment page which corresponds to the txnType you provide. e.g. 1-All, 11- Card, 12- Net-Banking, 13- Wallets, 14- UPI, 15 - Only allow Credit Cards, 16 -Only allow Debit Cards, 17 - EZEClick, 18 - ATM+PIN, 19 - MasterPass, 20 - EMI.
paymentOptionTypes String N To display more than one payment options on the Checkout page corresponds to paymentOptionTypes provided. parameter can now have values 1,11,12,13,14,15,16 and be "\_" underscore separated. e.g. 11_12.
zpPayOption String N Which Zaakpay Payment Gateway option have you used for this transaction. 1 digit only, numeric default value is 1. e.g. 0=on_zaakpay, 1=button_redirect, 2=app_link, 3=api.
checksum String Y To be calculated on all request parameters that are posted to Zaakpay API.
For APP LINK:
Checksum String Format: orderId=ABC&txnId=DEF
Final Response Link: applink?orderId=ABC&txnId=DEF&checksum=......
Response Attributes
These are the Response Attributes of Zaakpay Payment Gateway. Response Checksum is calculated based on the below Attributes only.

Fields Description
orderId It is a unique transaction identifier for merchant.
responseCode It is a max 3 digits Zaakpay’s Response code. E.g. Response code 100 is for Successful transaction.
responseDescription It is a description of Zaakpay’s Response code. E.g. Description of Response code 100 is “The transaction was completed successfully”.
checksum Checksum calculated by Zaakpay on all response attributes.
amount Transaction Amount in paisa.
doRedirect True or False
paymentMode Mode of the Payment. E.g. "card"
cardId Unique number generated for card (to fetch the stored card)
cardScheme Visa, MasterCard etc.
cardToken Masked card number First 4 & Last 4 digits of card numbe. E.g. 4012 XXXX XXXX 1881.
bank Name of bank for card.
bankid for Net Banking, ID of selected bank
paymentmethod Payment Method ID for Card and Net Banking transactions. For Card transaction, payment Method ID starts with C and N for Net Banking. It is alphanumeric value with max length 6. First letter is C or N, followed by 5 digits max.
cardhashId Unique id for each card number used in transaction.
productDescription As Received with the Request
product1Description As Received with the Request
product2Description As Received with the Request
product3Description As Received with the Request
product4Description As Received with the Request
pgTransId Zaakpay Transaction ID
pgTransTime Zaakpay Transaction Date & Time
CheckSum Calculation
For both integrity & data-authenticity verification before sending data to the API. We use an algorithm HMAC SHA-256 to calculate the checksum.
Checksum is calculated on all request parameters that is posted to the API. We require data to be posted to Zaakpay server in the NVP (Name-Value Pairs) format.

To calculate the checksum please follow the process below:

Create a list of all parameters which you are passing to the API. String used in checksum calculation has a predefined sequence in which parameters are to be concatenated.
Create a concatenated string in alphabetical order of all data values in your list, with ampersand '&' at the end of each item with the parameter name. e.g.amount=amountvalue&buyerAddress=buyerAddressvalue&buyerEmail=buyerEmailvalue&merchantIdentifier=merchantIdentifiervalueℴid=orderIdvalue&...
Calculate the checksum using the HMAC SHA-256 algorithm, the concatenated string as data and your generated secret key. Checksum String should be in the same order in which request parameters are posted.
The resulting checksum calculated should be posted to the Zaakpay API along with other data.
Note : The empty parameters are not to be used in the checksum calculation.

You can check the checksum string generated against the provided request parametershere. The secret key , returnUrl and currency were already configured for the sandbox environment.

📘
Want to simulate Zaakpay Express Checkout Flow?
Follow below steps to initiate the transactions.

Initiate Transaction
Click on Transact API to make a test transaction. Please refer to the below Image.
Insert Merchant Identifier and other fields on our Demo Page.
Click on the "Pay Now" button to proceed with the transaction on Zaakpay.
Use the Test Card details for our Staging Credentials and use live cards for our Live Environment.
Zaakpay will post the response of the transaction to the provided return URL.
Please try your first staging transaction here along with checksum string generation against the provided request attributes.

🚧
Trying on Live Environment? Please keep the below point in mind.
Only Live Credentials will work on Live Environment, which you can generate from Zaakpay Dashboard.
Fill required details "Website URL" and "Redirect URL" in Zaakpay Dashboard and save it ("Developers">"Integration Urls").
Use Live cards for Live transactions.
For more details, Please refer to our FAQ.
Sample HTML
This is the sample HTML for reference. It takes required attributes only to initiate a transaction.

Transact-API HTML [Staging]
Checksum String

<!DOCTYPE html>
<html>
   <head>
      <title>Zaakpay Checkout</title>
   </head>
   <body>
      <form id="zaakpayForm" method="post" action="https://api.zaakpay.com/api/paymentTransact/V13">
         <input type="hidden" name="merchantIdentifier" value="b19e8f103bce406cbd3476431b6b7973" />
         <input type="hidden" name="orderId" value="TXN1780568139376" />
         <input type="hidden" name="amount" value="1000" />
         <input type="hidden" name="currency" value="INR" />
         <input type="hidden" name="buyerEmail" value="test@example.com" />
         <input type="hidden" name="buyerFirstName" value="Test" />
         <input type="hidden" name="buyerPhoneNumber" value="9999999999" />
         <input type="hidden" name="productDescription" value="Test Product" />
         <input type="hidden" name="returnUrl" value="https://beta2.zaakpay.com/testMerchantOutput.jsp" />
         <input type="hidden" name="txnType" value="1" />
         <input type="hidden" name="mode" value="0" />
         <input type="hidden" name="checksum" value="9432c12aa8ce965b9df8345ebf453bcff47fa12c98bd74ea4c308875da1efde7" />
      </form>
      <script>document.getElementById('zaakpayForm').submit();</script>
   </body>
</html>

❗️
Getting Error code: 182 "Merchant Data not complete in our database" ?
To resolve this error please follow the below steps:

Login to your Zaakpay account
Go to Developers tab > Select "Integration Urls"
Fill in "Website URL" and "Redirect URL"
Save the data. Initiate new test transaction.
Sample Response
This is a sample response of above transaction.

Response
Webhook

orderId ZPTest_1629007746215446
responseCode 100
responseDescription The transaction was completed successfully.
checksum c8ad85f594f2c79e517715087405422b7bce125361dde65b49e4e8447607e8b9
amount 200
doRedirect false
paymentMode Wallet
cardId NA
cardScheme NA
cardToken NA
bank Mobikwik Wallet
bankid MW
paymentMethod N1053
cardhashid NA
productDescription NA
product1Description NA
product2Description NA
product3Description NA
product4Description NA
pgTransId ZP5cd9a0435670f
pgTransTime 10/05/2021 17:48:19
👍
Final Response after Redirection
After completion of transaction, Zaakpay will redirect back to merchant’s returnUrl with the Response Attributes.

Response Checksum
Response Checksum will be calculated on all parameters in the same order as given below. Prepare checksum string by concatenating all param value with ampersand '&' at the end of each value with the parameter name. For Instance, Please refer to below Response Checksum String and Generated Checksum.

Response Checksum String
Generated Checksum

amount=200&bank=Mobikwik Wallet&bankid=MW&cardId=NA&cardScheme=NA&cardToken=NA&cardhashid=NA&doRedirect=false&orderId=ZPTest_1629007746215446&paymentMethod=N1053&paymentMode=Wallet&responseCode=100&responseDescription=The transaction was completed successfully. &productDescription=NA&product1Description=NA&product2Description=NA&product3Description=NA&product4Description=NA&pgTransId=ZP5cd9a0435670f&pgTransTime=10/05/2021 17:48:19&
Zaakpay Payment Gateway Response codes
These are the transact API response codes. For more response code, Please download Zaakpay Express Checkout Flow Document Directly from here.

Response Code Response Description
100 The transaction was completed successfully.
101 Merchant not found. Please check your merchantIdentifier field.
102 Customer cancelled transaction.
103 Fraud Detected.
104 Customer Not Found.
105 Transaction details not matched.
106 IpAddress BlackListed.
107 Transaction Amount not in specified amount range.
108 Validation Successful.
109 Validation Failed.
110 MerchantIdentifier field missing or blank.
111 MerchantIdentifier Not Valid.
126 Date received with request was not valid.

https://developer.zaakpay.com/docs/redirect-flow
Greetings from Zaakpay!

As discussed over the phone, Please find below the test login credentials for your reference:

Express Checkout generated_key: 0678056d96914a8583fb518caf42828a
merchant_identifier: b19e8f103bce406cbd3476431b6b7973

Test Card details
Credit Card Number – 4111 1111 1111 1111
CVV: 123
for successExpiry: 07/29
OTP: 1234

https://developer.zaakpay.com/docs/redirect-flow
Server to Server Integration(Seamless Integration) "generated_key: 0678056d96914a8583fb518caf42828a
merchant_identifier: b19e8f103bce406cbd3476431b6b7973
PublicKey-MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEArZapncTc5THBmD34L+14HiVsisA/HwZAXBzcAyGGREJIzWBV3hrMq7qszAXwbkvvQPXVtCZDSLWt30vHtkHNXSh+yPfwewZQUzdARB7+8oPoqct4bfRkS+DYkLkAkIIFMUj3Rv8oGurqgRMS9qKpkzKhIe/a+N3Ndl18t+OZaIcx7Q1xiN1qllXtdUkHRdVTiav/eW2GVOnMVY8v6pQ11kEKd+7YVZr6egyYeHIOgh12MZpZosZO0e+cW0OXCZyUidh0kBZdCxVA58ausv0qkVaetNgY1qJ+IIHOc3I+nBivZibaaG1SwrnqbScOA5zjK1g+OO/d+Yb3uxxhyVrY7wIDAQAB

Encryption Key ID-xf8utxlDZA76bfq"
Test Card details
Credit Card Number – 4111 1111 1111 1111
CVV: 123
for successExpiry: 07/29
OTP: 1234 https://developer.zaakpay.com/docs/seamless-flow

In case you need any further assistance, please feel free to reach out.

---

## Zaakpay Production (Live) Credentials

- **API Key**: `4d653b8ae8554a6ea4536d5578507308`
- **Merchant Identifier**: `eb4dbfce670645f39f6d44586032e888`
- **Secret Key**: `118e1112c21b49dc9fab715379a27f4e`
- **Key ID**: `qFemLsbRoZWWyou`
- **Encryption Public Key**: `MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAuTvTIbEfyD2n4jRacqzks0JvicXLhxxiojMh/PcvlKxm//98UlWPqBrJhFup268k9kSNaeevj4LzPx4ELgHV1JLBFZDLv4y2nF26+VW778vZm2Pi77RtagU6o+CCXd2/bvgMHX7BJ/HnE6pALej9tjTXWxyalHXYcN+GdqK/31nevxcClP7pDl+24ESLDQhlbKUW6Sn66oXc/H1LiNe2W3qsymd9PRVHZSWnoD9bG6V0EAvvSCWdnROUZJ0fGRn5s3IbTU7ldk6+AzWyzneNs5o3YcryFxRXZJKEwjPdbZfNOkKNDGEvf6BF6sQb1KeyiS5/4RSJwvIzxGsJDHekWQIDAQAB`
- **Action URL**: `https://api.zaakpay.com/api/paymentTransact/V13`
- **Status Check URL**: `https://api.zaakpay.com/api/payments/v1/status`
- **Test / Discount Coupon for ₹10**: `ELITETEST10` and `TEST987`

---

## Secret Admin & Staff Portal

- **Secret Keyboard Shortcut**: `Ctrl + K + B`
- **Direct Route**: `/admin/login` or `/admin`
- **Master Admin Login**:
  - Email: `kabirhaldar4444@gmail.com`
  - Default Password: `123456`
  - Role: `Superadmin` (Full master access: manage QR codes, bank details, users, and passwords)
- **Sample Staff Login**:
  - Email: `staff@elitetoolistic.com`
  - Default Password: `123456`
  - Role: `Staff` (Operational access: view and upload QR codes and bank details)
- **Master Recovery Key for Password Reset**:
  - `ELITE-RECOVER-2026`
- **Database Tables (Supabase)**:
  - `qr_codes`
  - `bank_details`
  - `admin_users`
  - SQL setup script: [supabase_schema.sql](file:///c:/Users/Iron%20Man/Downloads/React%20Js%20Websites/Elitetoolistic-ReactJs/supabase_schema.sql)
