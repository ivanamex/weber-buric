# STEP-98B: signed documents download as a real PDF

Ivana (18 Dec, iPhone): "Imprimir o guardar en PDF" on the carta responsiva produced nothing (iOS doesn't print from an installed web app).

1. "Descargar PDF" builds the PDF in the phone itself (jsPDF, loaded only when pressed): club name, title, rider, the exact text signed, the ficha's answers or the image choice, the drawn signature with name and relationship, and the record (date, how, account, IP, document version, SHA-256 of the text). Page numbers and "page x of y".
2. iPhone/Android: opens the share sheet with the file (save to Files, WhatsApp, email); computer: downloads `firma-<doc>-<rider>-<date>.pdf`.
3. Same for the three documents, family and club.
