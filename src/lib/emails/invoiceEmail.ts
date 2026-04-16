interface InvoiceEmailProps {
  companyName: string;
  clientName: string;
  invoiceNumber: string;
  amount: string;
  dueDate: string;
}

export function invoiceEmailHtml({
  companyName,
  clientName,
  invoiceNumber,
  amount,
  dueDate,
}: InvoiceEmailProps): string {
  return `
<!DOCTYPE html>
<html lang="hr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Novi račun - ${companyName}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background-color: #01696f; padding: 30px 40px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 600;">${companyName}</h1>
              <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Nova faktura</p>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px;">
              <p style="margin: 0 0 20px 0; color: #333333; font-size: 16px; line-height: 1.5;">
                Poštovani <strong>${clientName}</strong>,
              </p>
              <p style="margin: 0 0 30px 0; color: #555555; font-size: 15px; line-height: 1.6;">
                U privitku Vam šaljemo račun <strong style="color: #01696f;">#${invoiceNumber}</strong>.
              </p>
              
              <!-- Invoice Details Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8f9fa; border-left: 4px solid #01696f; border-radius: 4px; margin-bottom: 30px;">
                <tr>
                  <td style="padding: 24px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding-bottom: 12px;">
                          <span style="color: #777777; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Broj računa</span>
                          <p style="margin: 4px 0 0 0; color: #333333; font-size: 18px; font-weight: 600;">#${invoiceNumber}</p>
                        </td>
                        <td align="right" style="padding-bottom: 12px;">
                          <span style="color: #777777; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Iznos</span>
                          <p style="margin: 4px 0 0 0; color: #01696f; font-size: 22px; font-weight: 700;">${parseFloat(amount).toFixed(2)} €</p>
                        </td>
                      </tr>
                      <tr>
                        <td colspan="2" style="padding-top: 12px; border-top: 1px solid #e0e0e0;">
                          <span style="color: #777777; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Rok plaćanja</span>
                          <p style="margin: 4px 0 0 0; color: #333333; font-size: 16px; font-weight: 500;">${dueDate}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0 0 20px 0; color: #555555; font-size: 15px; line-height: 1.6;">
                Molimo da izvršite uplatu do navedenog roka. Za sva pitanja stojimo Vam na raspolaganju.
              </p>
              
              <p style="margin: 30px 0 0 0; color: #555555; font-size: 15px; line-height: 1.6;">
                Lijep pozdrav,<br>
                <strong style="color: #01696f;">${companyName}</strong>
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f8f9fa; padding: 24px 40px; text-align: center; border-top: 1px solid #e0e0e0;">
              <p style="margin: 0; color: #888888; font-size: 12px; line-height: 1.5;">
                Ova poruka je automatski generirana. Molimo ne odgovarajte na ovaj email.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}
