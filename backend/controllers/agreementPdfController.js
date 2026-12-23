const PDFDocument = require('pdfkit');
const prisma = require('../config/database');
const fs = require('fs');
const path = require('path');

async function downloadAgreementPdf(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid agreement ID.' });
    }

    const agreement = await prisma.rentalAgreement.findUnique({
      where: { id },
      include: {
        property: true,
        owner: true,
        tenant: true,
      },
    });

    if (!agreement) {
      return res.status(404).json({ error: 'Agreement not found.' });
    }

    const authorized =
      req.user.role === 'ADMIN' ||
      req.user.id === agreement.owner_id ||
      req.user.id === agreement.tenant_id;

    if (!authorized) {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    const doc = new PDFDocument({
      size: 'A4',
      margin: 50,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Rental-Agreement-${id}.pdf"`
    );

    doc.pipe(res);

    const date = (value) =>
      value ? new Date(value).toLocaleDateString('en-IN') : 'Not available';

    // Resolve a saved signature path safely.
    const getSignaturePath = (savedPath) => {
      if (
        !savedPath ||
        !/^signatures\/[a-zA-Z0-9-]+\.png$/.test(savedPath)
      ) {
        return null;
      }

      const fullPath = path.join(
        __dirname,
        '..',
        'private_uploads',
        savedPath
      );

      return fs.existsSync(fullPath) ? fullPath : null;
    };

    doc.fontSize(20).text('RENTAL PAY', { align: 'center' });
    doc.moveDown(0.5);

    doc.fontSize(16).text('RESIDENTIAL RENTAL AGREEMENT', {
      align: 'center',
    });

    doc.moveDown();

    doc.fontSize(10).text(`Agreement Number: RP-${agreement.id}`);
    doc.text(`Agreement Date: ${date(agreement.created_at)}`);
    doc.moveDown();

    doc.fontSize(12).text('1. PARTIES TO THE AGREEMENT', {
      underline: true,
    });

    doc.moveDown(0.5);

    doc.fontSize(10)
      .text(`Owner/Landlord: ${agreement.owner.full_name}`)
      .text(`Owner Email: ${agreement.owner.email}`)
      .text(`Owner Phone: ${agreement.owner.phone || 'Not provided'}`)
      .moveDown()
      .text(`Tenant: ${agreement.tenant.full_name}`)
      .text(`Tenant Email: ${agreement.tenant.email}`)
      .text(`Tenant Phone: ${agreement.tenant.phone || 'Not provided'}`);

    doc.moveDown();

    doc.fontSize(12).text('2. PROPERTY DETAILS', { underline: true });
    doc.moveDown(0.5);

    doc.fontSize(10)
      .text(`Property: ${agreement.property.title}`)
      .text(`Address: ${agreement.property.address}`)
      .text(`City: ${agreement.property.city}`)
      .text(`State: ${agreement.property.state}`);

    doc.moveDown();

    doc.fontSize(12).text('3. RENT AND SECURITY DEPOSIT', {
      underline: true,
    });

    doc.moveDown(0.5);

    doc.fontSize(10)
      .text(`Monthly Rent: INR ${Number(agreement.monthly_rent).toFixed(2)}`)
      .text(`Security Deposit: INR ${Number(agreement.security_deposit).toFixed(2)}`)
      .text(`Agreement Start Date: ${date(agreement.start_date)}`)
      .text(`Agreement End Date: ${date(agreement.end_date)}`);

    doc.moveDown();

    doc.fontSize(12).text('4. TERMS AND CONDITIONS', {
      underline: true,
    });

    doc.moveDown(0.5);

    doc.fontSize(10).text(
      agreement.terms || 'Additional terms to be mutually agreed in writing.',
      { align: 'justify' }
    );

    doc.moveDown(2);

    doc.fontSize(12).text('5. DECLARATION', { underline: true });
    doc.moveDown(0.5);

    doc.fontSize(10).text(
      'Both parties confirm that they have read and understood the details and terms recorded in this agreement and agree to proceed subject to applicable laws and required stamping/registration.'
    );

    // DIGITAL SIGNATURE SECTION
    doc.moveDown(2);

    if (doc.y + 175 > doc.page.height - 50) {
      doc.addPage();
    }

    doc.fontSize(12).text('6. DIGITAL SIGNATURES', {
      underline: true,
    });

    doc.moveDown();

    const ownerSignaturePath = getSignaturePath(
      agreement.owner_signature
    );

    const tenantSignaturePath = getSignaturePath(
      agreement.tenant_signature
    );

    const signatureY = doc.y + 10;

    const leftX = 50;
    const rightX = 320;

    // Owner signature image
    if (ownerSignaturePath) {
      doc.image(ownerSignaturePath, leftX, signatureY, {
        fit: [200, 65],
        align: 'center',
        valign: 'center',
      });
    } else {
      doc.fontSize(10).text(
        'Pending Signature',
        leftX,
        signatureY + 20
      );
    }

    // Tenant signature image
    if (tenantSignaturePath) {
      doc.image(tenantSignaturePath, rightX, signatureY, {
        fit: [200, 65],
        align: 'center',
        valign: 'center',
      });
    } else {
      doc.fontSize(10).text(
        'Pending Signature',
        rightX,
        signatureY + 20
      );
    }

    const lineY = signatureY + 78;

    doc.moveTo(leftX, lineY)
      .lineTo(leftX + 200, lineY)
      .stroke();

    doc.moveTo(rightX, lineY)
      .lineTo(rightX + 200, lineY)
      .stroke();

    doc.fontSize(10)
      .text('Owner/Landlord Signature', leftX, lineY + 8)
      .text('Tenant Signature', rightX, lineY + 8);

    doc.fontSize(9)
      .text(`Name: ${agreement.owner.full_name}`, leftX, lineY + 25)
      .text(`Name: ${agreement.tenant.full_name}`, rightX, lineY + 25);

    doc.text(
      `Signed Date: ${agreement.owner_signed_at ? date(agreement.owner_signed_at) : 'Not signed'}`,
      leftX,
      lineY + 40
    );

    doc.text(
      `Signed Date: ${agreement.tenant_signed_at ? date(agreement.tenant_signed_at) : 'Not signed'}`,
      rightX,
      lineY + 40
    );

    // Witnesses
    doc.y = lineY + 75;

    if (doc.y + 90 > doc.page.height - 50) {
      doc.addPage();
    }

    doc.fontSize(12).text('7. WITNESSES', {
      underline: true,
    });

    doc.moveDown();

    doc.fontSize(10)
      .text(`Witness 1: ${agreement.witness1_name || '________________________'}`)
      .text(`Address: ${agreement.witness1_address || '________________________'}`);

    doc.moveDown();

    doc.text(`Witness 2: ${agreement.witness2_name || '________________________'}`)
      .text(`Address: ${agreement.witness2_address || '________________________'}`);

    doc.moveDown(2);

    doc.fontSize(8).text(
      'Note: This is a digitally generated draft. Applicable stamp duty, registration and execution requirements must be completed under the relevant state laws. This PDF is not proof of Aadhaar verification or a legally authenticated electronic signature.',
      { align: 'justify' }
    );

    doc.end();

  } catch (error) {
    next(error);
  }
}

module.exports = { downloadAgreementPdf };