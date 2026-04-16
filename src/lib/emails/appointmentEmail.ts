interface AppointmentEmailProps {
  companyName: string;
  clientName: string;
  title: string;
  date: string;
  time: string;
}

export function appointmentReminderHtml({
  companyName,
  clientName,
  title,
  date,
  time,
}: AppointmentEmailProps): string {
  return `
<!DOCTYPE html>
<html lang="hr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Podsjetnik na termin - ${companyName}</title>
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
              <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Podsjetnik na termin</p>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px;">
              <p style="margin: 0 0 20px 0; color: #333333; font-size: 16px; line-height: 1.5;">
                Poštovani <strong>${clientName}</strong>,
              </p>
              <p style="margin: 0 0 30px 0; color: #555555; font-size: 15px; line-height: 1.6;">
                Podsjećamo Vas na zakazani termin:
              </p>
              
              <!-- Appointment Details Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8f9fa; border-left: 4px solid #01696f; border-radius: 4px; margin-bottom: 30px;">
                <tr>
                  <td style="padding: 24px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td colspan="2" style="padding-bottom: 16px;">
                          <span style="color: #777777; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Naziv termina</span>
                          <p style="margin: 4px 0 0 0; color: #333333; font-size: 20px; font-weight: 600;">${title}</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding-top: 16px; border-top: 1px solid #e0e0e0; width: 50%;">
                          <span style="color: #777777; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Datum</span>
                          <p style="margin: 4px 0 0 0; color: #333333; font-size: 18px; font-weight: 500;">${date}</p>
                        </td>
                        <td style="padding-top: 16px; border-top: 1px solid #e0e0e0; padding-left: 20px;">
                          <span style="color: #777777; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Vrijeme</span>
                          <p style="margin: 4px 0 0 0; color: #01696f; font-size: 22px; font-weight: 700;">${time}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0 0 20px 0; color: #555555; font-size: 15px; line-height: 1.6;">
                Ukoliko ne možete doći na zakazani termin, molimo Vas da nas kontaktirate što prije kako bismo mogli dogovoriti novi termin.
              </p>
              
              <p style="margin: 30px 0 0 0; color: #555555; font-size: 15px; line-height: 1.6;">
                Radujemo se Vašem dolasku!<br>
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
