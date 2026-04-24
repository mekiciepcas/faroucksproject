import { Injectable } from '@nestjs/common';
import type { PaymentProvider, PaymentPurpose } from '@prisma/client';
import PDFDocument from 'pdfkit';

interface Args {
  paymentId: string;
  amountFcfa: number;
  purpose: PaymentPurpose;
  payerName: string;
  payerEmail: string;
  provider: PaymentProvider;
  paidAt: Date;
}

@Injectable()
export class ReceiptService {
  async generate(args: Args): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      const doc = new PDFDocument({ size: 'A4', margin: 48 });
      doc.on('data', (chunk) => chunks.push(chunk as Buffer));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header (brand colors)
      doc.rect(0, 0, doc.page.width, 56).fill('#008751');
      doc.fillColor('white').font('Helvetica-Bold').fontSize(20)
        .text('Reçu de paiement', 48, 18);

      doc.fillColor('#0F172A').font('Helvetica').fontSize(10);
      doc.moveDown(4);
      doc.font('Helvetica-Bold').text('Alumni Network 2iE & EIER-ESTHER');
      doc.font('Helvetica').text('Chapitre Côte d\u2019Ivoire');
      doc.text('contact@alumni-2ie.org');
      doc.moveDown();

      // Box
      const top = doc.y;
      doc.rect(48, top, doc.page.width - 96, 200).strokeColor('#E2E8F0').stroke();

      const x = 64;
      let y = top + 16;
      const row = (label: string, value: string) => {
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#64748B').text(label, x, y);
        doc.font('Helvetica').fontSize(12).fillColor('#0F172A').text(value, x + 180, y);
        y += 24;
      };

      row('Nº de transaction', args.paymentId);
      row('Date', args.paidAt.toLocaleString('fr-FR'));
      row('Bénéficiaire', args.payerName);
      row('E-mail', args.payerEmail);
      row('Objet', this.label(args.purpose));
      row('Méthode', args.provider === 'STRIPE' ? 'Carte bancaire (Stripe)' : 'Mobile Money / Carte (CinetPay)');
      row('Montant', `${args.amountFcfa.toLocaleString('fr-FR')} FCFA`);

      doc.moveDown(4);
      doc.font('Helvetica-Oblique').fontSize(9).fillColor('#64748B').text(
        'Ce reçu fait office de justificatif de paiement. Aucune action supplémentaire n\u2019est requise. Pour toute question, écrivez à contact@alumni-2ie.org.',
        48,
        undefined,
        { width: doc.page.width - 96 },
      );

      doc.end();
    });
  }

  private label(p: PaymentPurpose): string {
    if (p === 'MEMBERSHIP') return 'Cotisation annuelle';
    if (p === 'GALA') return 'Ticket Gala';
    return 'Paiement';
  }
}
