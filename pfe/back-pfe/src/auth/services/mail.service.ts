// src/services/mail.service.ts
import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { EmailDto } from '../dto/email.dto';
import { Status } from '@prisma/client';


@Injectable()
export class MailService {

  emailTransporter() {
    const transporter = nodemailer.createTransport({
      host: process.env.HOST,
      port: Number(process.env.EMAIL_PORT),
      secure: false,
      auth: {
        user: process.env.EMAIL_SENDER,
        pass: process.env.EMAIL_PWD,
      }
    })
    return transporter;
  }

  async sendEmail(dto: EmailDto) {
    const { recipient, subject, html, text } = dto;
    const transport = this.emailTransporter();
    const options: nodemailer.SendEmailOptions = {
      from: process.env.EMAIL_SENDER,
      to: recipient,
      subject: subject,
      html: html,
    };
    if (text) options.text = text;

    try {
      await transport.sendMail(options);
      console.log("Email sent successfully!");

    } catch (error) {
      console.error("Error: can't send email", error);
    }
  }

  // Inside MailService class
  // Inside your existing MailService class
  async sendWelcomeEmail(recipient: string, agencyName: string) {
    const htmlContent = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333;">
      <h2 style="color: #2c3e50;">Bienvenue, ${agencyName}!</h2>
      <p>Nous avons le plaisir de vous informer que votre compte agence a été créé avec succès sur notre plateforme.</p>
      <p>Vous pouvez désormais accéder à votre tableau de bord pour gérer vos hôtels et vos réservations.</p>
      <hr style="border: 0; border-top: 1px solid #eee;" />
      <p style="font-size: 0.9em; color: #777;">Ceci est un message automatique, merci de ne pas y répondre.</p>
    </div>
  `;

    return this.sendEmail({
      recipient,
      subject: 'Confirmation de création de compte Agence',
      html: htmlContent,
    });
  }

  // desactivation status
  async sendDeactivationEmail(recipient: string, name: string) {
  console.log('--- DEBUG: sendDeactivationEmail started for:', recipient);

  const htmlContent = `
    <div style="font-family: sans-serif; padding: 20px;">
      <h2>Notification de compte</h2>
      <p>Bonjour ${name}, votre compte a été désactivé.</p>
    </div>
  `;

  try {
    const result = await this.sendEmail({
      recipient,
      subject: 'Compte désactivé',
      html: htmlContent,
    });
    console.log('--- DEBUG: sendEmail finished result:', result);
    return result;
  } catch (err) {
    console.error('--- DEBUG: sendEmail CRASHED:', err);
  }
}

async sendReservationApproved(recipient: string, reservation: any) {
  const htmlContent = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
      <h2 style="color: #2e7d32;">✅ Réservation Confirmée</h2>
      <p>Bonjour,</p>
      <p>Votre réservation a été <strong>approuvée</strong> avec succès.</p>
      <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
        <tr style="background-color: #f5f5f5;">
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>Chambre</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">${reservation.room?.type ?? 'N/A'}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>Check-in</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">${new Date(reservation.checkIn).toLocaleDateString('fr-FR')}</td>
        </tr>
        <tr style="background-color: #f5f5f5;">
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>Check-out</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">${new Date(reservation.checkOut).toLocaleDateString('fr-FR')}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>Total</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">${reservation.totalPrice} USD</td>
        </tr>
        <tr style="background-color: #f5f5f5;">
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>Paiement</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">${reservation.paymentStatus}</td>
        </tr>
      </table>
      <p style="margin-top: 20px;">Merci pour votre confiance. À bientôt !</p>
      <p style="font-size: 0.9em; color: #777;">Ceci est un message automatique, merci de ne pas y répondre.</p>
    </div>
  `;

  return this.sendEmail({
    recipient,
    subject: '✅ Votre réservation est confirmée !',
    html: htmlContent,
  });
}

// Ajouter à la fin de la classe MailService, avant la dernière accolade

async sendAgencyPendingEmail(recipient: string, agencyName: string, patente: string) {
  const htmlContent = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
                line-height: 1.6; color: #333; max-width: 600px; 
                margin: auto; padding: 30px; border: 1px solid #eee; border-radius: 12px;">
      
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #4f46e5; font-size: 28px; margin: 0;">Booster BC</h1>
        <p style="color: #6b7280; margin: 4px 0 0;">Plateforme de gestion hôtelière</p>
      </div>

      <h2 style="color: #2c3e50;">Dossier reçu, ${agencyName} !</h2>
      
      <p>Nous avons bien reçu votre demande d'inscription en tant qu'agence partenaire.</p>
      
      <div style="background: #f8f7ff; border-left: 4px solid #4f46e5; 
                  padding: 16px 20px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 0; font-size: 14px; color: #6b7280;">Numéro de patente soumis</p>
        <p style="margin: 4px 0 0; font-size: 18px; font-weight: bold; 
                  font-family: monospace; color: #4f46e5; letter-spacing: 2px;">
          ${patente}
        </p>
      </div>

      <p>Notre équipe va vérifier votre dossier dans les <strong>24 à 48 heures</strong> 
         ouvrables. Vous recevrez un email dès que votre espace sera activé.</p>

      <div style="background: #fefce8; border: 1px solid #fde68a; 
                  padding: 14px 18px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 0; font-size: 13px; color: #92400e;">
          ⏳ <strong>Statut actuel :</strong> En attente de validation
        </p>
      </div>

      <hr style="border: 0; border-top: 1px solid #eee; margin: 24px 0;" />
      <p style="font-size: 12px; color: #9ca3af; text-align: center;">
        Ceci est un message automatique, merci de ne pas y répondre.<br/>
        © Booster BC — Tous droits réservés
      </p>
    </div>
  `;

  return this.sendEmail({
    recipient,
    subject: 'Booster BC — Votre dossier est en cours de vérification',
    html: htmlContent,
  });
}

async sendAgencyApprovedEmail(recipient: string, agencyName: string) {
  const loginUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/login`;

  const htmlContent = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
                line-height: 1.6; color: #333; max-width: 600px; 
                margin: auto; padding: 30px; border: 1px solid #eee; border-radius: 12px;">
      
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #4f46e5; font-size: 28px; margin: 0;">Booster BC</h1>
        <p style="color: #6b7280; margin: 4px 0 0;">Plateforme de gestion hôtelière</p>
      </div>

      <div style="text-align: center; margin-bottom: 24px;">
        <div style="display: inline-block; background: #d1fae5; 
                    border-radius: 50%; padding: 16px; font-size: 40px;">
          ✅
        </div>
      </div>

      <h2 style="color: #065f46; text-align: center;">
        Félicitations, ${agencyName} !
      </h2>
      
      <p style="text-align: center;">
        Votre dossier a été <strong>validé</strong> par notre équipe. 
        Votre espace agence est maintenant <strong>actif</strong>.
      </p>

      <div style="background: #f0fdf4; border: 1px solid #86efac; 
                  padding: 14px 18px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 0; font-size: 13px; color: #166534;">
          ✔️ <strong>Statut :</strong> Agence approuvée et activée
        </p>
      </div>

      <p>Vous pouvez dès à présent :</p>
      <ul style="padding-left: 20px; color: #374151;">
        <li>Vous connecter à votre tableau de bord</li>
        <li>Ajouter et gérer vos hôtels</li>
        <li>Gérer vos réservations</li>
      </ul>

      <div style="text-align: center; margin: 32px 0;">
        <a href="${loginUrl}" 
           style="background: #4f46e5; color: white; padding: 14px 32px; 
                  border-radius: 10px; text-decoration: none; font-weight: bold; 
                  font-size: 16px; display: inline-block;">
          Accéder à mon espace →
        </a>
      </div>

      <hr style="border: 0; border-top: 1px solid #eee; margin: 24px 0;" />
      <p style="font-size: 12px; color: #9ca3af; text-align: center;">
        Ceci est un message automatique, merci de ne pas y répondre.<br/>
        © Booster BC — Tous droits réservés
      </p>
    </div>
  `;

  return this.sendEmail({
    recipient,
    subject: 'Booster BC — Votre espace agence est activé !',
    html: htmlContent,
  });
}
async sendAgencyRejectedEmail(recipient: string, agencyName: string) {
  const htmlContent = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
                line-height: 1.6; color: #333; max-width: 600px; 
                margin: auto; padding: 30px; border: 1px solid #eee; border-radius: 12px;">
      
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #4f46e5; font-size: 28px; margin: 0;">Booster BC</h1>
        <p style="color: #6b7280; margin: 4px 0 0;">Plateforme de gestion hôtelière</p>
      </div>

      <div style="text-align: center; margin-bottom: 24px;">
        <div style="display: inline-block; background: #fee2e2; 
                    border-radius: 50%; padding: 16px; font-size: 40px;">❌</div>
      </div>

      <h2 style="color: #991b1b; text-align: center;">
        Dossier non retenu, ${agencyName}
      </h2>

      <p style="text-align: center;">
        Après examen de votre dossier, nous ne sommes pas en mesure de valider 
        votre inscription en tant qu'agence partenaire pour le moment.
      </p>

      <div style="background: #fef2f2; border: 1px solid #fca5a5; 
                  padding: 14px 18px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 0; font-size: 13px; color: #991b1b;">
          ✖️ <strong>Statut :</strong> Demande refusée
        </p>
      </div>

      <p>Si vous pensez qu'il s'agit d'une erreur ou si vous souhaitez soumettre 
         un nouveau dossier avec des informations corrigées, n'hésitez pas à nous contacter.</p>

      <hr style="border: 0; border-top: 1px solid #eee; margin: 24px 0;" />
      <p style="font-size: 12px; color: #9ca3af; text-align: center;">
        Ceci est un message automatique, merci de ne pas y répondre.<br/>
        © Booster BC — Tous droits réservés
      </p>
    </div>
  `;

  return this.sendEmail({
    recipient,
    subject: 'Booster BC — Votre demande d\'inscription n\'a pas été retenue',
    html: htmlContent,
  });
}
}