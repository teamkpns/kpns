import { Application, ClubSettings } from '@/types';
import { MEMBERSHIP_DECLARATION, MEMBERSHIP_TERMS } from '@/lib/membership-terms';
import { calculateMembershipFeeBreakdown, formatDate, maskAadhaar } from '@/lib/utils';
import { DEFAULT_CLUB_SETTINGS } from '@/lib/constants';

export interface ApplicationPdfOptions {
  audience?: 'APPLICANT' | 'ADMIN';
  memberPhotoUrl?: string;
}

function escapeHtml(value?: string | number | null): string {
  if (value === undefined || value === null || value === '') return '—';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildApplicationHtml(
  app: Application,
  clubSettings?: Partial<ClubSettings>,
  origin: string = '',
  options: ApplicationPdfOptions = {}
): string {
  const audience = options.audience || 'APPLICANT';
  const isApproved = (app.status || '').toUpperCase() === 'APPROVED';
  const isRejected = (app.status || '').toUpperCase() === 'REJECTED';

  const clubEnglish = clubSettings?.clubNameEnglish || DEFAULT_CLUB_SETTINGS.clubNameEnglish;
  const clubBengali = clubSettings?.clubNameBengali || DEFAULT_CLUB_SETTINGS.clubNameBengali;
  const clubAddress = clubSettings?.address || DEFAULT_CLUB_SETTINGS.address;
  const regNumber = clubSettings?.registrationNumber || DEFAULT_CLUB_SETTINGS.registrationNumber;
  const logoSrc = `${origin}/img/logo.png`;

  const fallbackBreakdown = calculateMembershipFeeBreakdown(
    app.appliedDate ? new Date(app.appliedDate) : new Date()
  );
  const regFee = app.registrationFee ?? fallbackBreakdown.registrationFee;
  const monthlyFee = app.monthlySubscriptionFee ?? fallbackBreakdown.monthlySubscriptionFee;
  const subMonths = app.subscriptionMonths ?? fallbackBreakdown.monthsCount;
  const subPeriod = app.subscriptionPeriod || fallbackBreakdown.periodLabel;
  const subTotal = app.subscriptionTotal ?? fallbackBreakdown.subscriptionTotal;
  const totalPayable = app.totalPayableAmount ?? fallbackBreakdown.totalAmount;
  const paymentModeLabel =
    app.paymentMode === 'ONLINE'
      ? 'Online Payment (UPI / Bank Transfer)'
      : app.paymentMode === 'OFFLINE'
        ? 'Offline Payment (Cash / Office)'
        : 'Pending Verification';

  const statusClass = isApproved
    ? 'status-approved'
    : isRejected
      ? 'status-rejected'
      : 'status-pending';

  const termsRows = MEMBERSHIP_TERMS.map(
    (term) => `
      <div class="term-row">
        <div class="term-check">✓</div>
        <div class="term-body">
          <div class="term-title">${escapeHtml(term.title)}</div>
          <div class="term-en">${escapeHtml(term.english)}</div>
          <div class="term-bn">${escapeHtml(term.bengali)}</div>
        </div>
      </div>
    `
  ).join('');

  // Point 3: After APPROVED by admin, under 1. PERSONAL INFORMATION, applicant photo position must exist
  const applicantPhotoBox = isApproved
    ? `
      <div class="photo-box">
        ${
          options.memberPhotoUrl
            ? `<img src="${escapeHtml(options.memberPhotoUrl)}" alt="Applicant Photo" class="photo-img" />`
            : `<div class="photo-placeholder">
                <div class="photo-icon">PHOTO</div>
                <div class="photo-hint">Affix Passport Size Photo Here</div>
              </div>`
        }
        <div class="photo-caption">Applicant Photo</div>
      </div>
    `
    : '';

  // Point 4: After APPROVED by admin, under 4. MEMBERSHIP TERMS & CONDITIONS, applicant signature position
  const applicantSignatureBlock = isApproved
    ? `
      <div class="applicant-sign-row">
        <div class="sign-meta">
          <div><span class="sign-meta-label">Date:</span> ______________________</div>
          <div style="margin-top:6px;"><span class="sign-meta-label">Place:</span> ______________________</div>
        </div>
        <div class="sign-box">
          <div class="sign-space"></div>
          <div class="sign-line">
            <div class="sign-title">Applicant Signature / আবেদনকারীর স্বাক্ষর</div>
            <div class="sign-name">${escapeHtml(app.name)}</div>
          </div>
        </div>
      </div>
    `
    : '';

  // Points 1, 2, 5:
  // - Do NOT show "5. FOR EXECUTIVE COMMITTEE / OFFICE USE ONLY" for Applicant
  // - Show for Admin; when APPROVED, fill Assigned Member ID and From No., and show Payment Verified By & Secretary/President signature & stamp positions
  const officeUseSection =
    audience === 'ADMIN'
      ? `
        <div class="section office-box">
          <div class="section-title">5. For Executive Committee / Office Use Only</div>
          <table class="grid-table office-meta-table">
            <tr>
              <th>From No.</th>
              <td>${isApproved ? `<strong>${escapeHtml(app.fromNo)}</strong>` : '___________________________'}</td>
              <th>Assigned Member ID</th>
              <td>${
                isApproved
                  ? `<strong class="member-id-val">${escapeHtml(app.memberId)}</strong>`
                  : '___________________________'
              }</td>
            </tr>
            <tr>
              <th>Application Received On</th>
              <td>${escapeHtml(formatDate(app.appliedDate))}</td>
              <th>Admission Date</th>
              <td>${isApproved ? escapeHtml(formatDate(app.admissionDate)) : '___________________________'}</td>
            </tr>
          </table>

          <div class="stamp-grid">
            <div class="stamp-card">
              <div class="stamp-header">
                <span class="label">Payment Verified By:</span>
                <span class="fill-line"></span>
              </div>
              <div class="stamp-space">Signature &amp; Official Stamp</div>
              <div class="stamp-footer">Signature &amp; Stamp (Payment Verifier / Treasurer)</div>
            </div>

            <div class="stamp-card">
              <div class="stamp-header">
                <span class="label">Secretary / President:</span>
                <span class="fill-line"></span>
              </div>
              <div class="stamp-space">Signature &amp; Official Stamp</div>
              <div class="stamp-footer">Signature &amp; Stamp (Secretary / President)</div>
            </div>
          </div>
        </div>
      `
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>KPNS-Application-${escapeHtml(app.id)}</title>
  <style>
    @page {
      size: A4;
      margin: 12mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
      color: #111827;
      background: #ffffff;
      font-size: 11px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    /* Point 7: Club logo watermark repeated on every printed page */
    .watermark {
      position: fixed;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      z-index: 9999;
    }
    .watermark img {
      width: 340px;
      height: 340px;
      object-fit: contain;
      opacity: 0.08;
    }
    .doc-wrap {
      width: 100%;
      position: relative;
      z-index: 1;
    }
    .header {
      display: flex;
      align-items: center;
      gap: 14px;
      border-bottom: 2.5px solid #3447AA;
      padding-bottom: 10px;
      margin-bottom: 12px;
    }
    .logo {
      width: 56px;
      height: 56px;
      object-fit: contain;
      border-radius: 10px;
      border: 1px solid #E5E7EB;
      padding: 2px;
      background: #FFFFFF;
    }
    .club-info {
      flex: 1;
    }
    .club-en {
      font-size: 15px;
      font-weight: 900;
      color: #3447AA;
      letter-spacing: 0.3px;
      margin: 0;
    }
    .club-bn {
      font-size: 13px;
      font-weight: 700;
      color: #1F2937;
      margin: 1px 0;
    }
    .club-meta {
      font-size: 9.5px;
      color: #6B7280;
    }
    .doc-badge {
      background: #3447AA;
      color: #FFFFFF;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      padding: 6px 10px;
      border-radius: 6px;
      text-align: center;
    }
    .meta-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #F8FAFC;
      border: 1px solid #E5E7EB;
      border-radius: 8px;
      padding: 8px 12px;
      margin-bottom: 12px;
    }
    .meta-item .label {
      display: block;
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      color: #6B7280;
    }
    .meta-item .val {
      font-size: 12px;
      font-weight: 800;
      color: #111827;
    }
    .app-id {
      font-family: Consolas, 'Courier New', monospace;
      color: #3447AA !important;
      font-size: 13px !important;
    }
    .status-pill {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .status-approved {
      color: #15803D;
      background-color: #DCFCE7;
      border: 1.5px solid #16A34A;
    }
    .status-rejected {
      color: #B91C1C;
      background-color: #FEE2E2;
      border: 1.5px solid #DC2626;
    }
    .status-pending {
      color: #B45309;
      background-color: #FEF3C7;
      border: 1.5px solid #D97706;
    }
    .section {
      margin-bottom: 12px;
      break-inside: avoid;
    }
    .section-terms {
      margin-bottom: 12px;
    }
    .section-title {
      background: #EEF2FF;
      color: #3447AA;
      font-size: 10.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 5px 10px;
      border-left: 3.5px solid #3447AA;
      margin-bottom: 6px;
    }
    .personal-layout {
      display: flex;
      gap: 10px;
      align-items: stretch;
    }
    .personal-table-wrap {
      flex: 1;
      min-width: 0;
    }
    .photo-box {
      width: 108px;
      flex-shrink: 0;
      border: 1.5px solid #9CA3AF;
      border-radius: 6px;
      background: #FAFAFA;
      padding: 5px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      text-align: center;
    }
    .photo-img {
      width: 94px;
      height: 110px;
      object-fit: cover;
      border-radius: 4px;
      border: 1px solid #E5E7EB;
    }
    .photo-placeholder {
      width: 94px;
      height: 108px;
      border: 1px dashed #9CA3AF;
      border-radius: 4px;
      background: #FFFFFF;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 6px;
      color: #6B7280;
    }
    .photo-icon {
      font-size: 10px;
      font-weight: 800;
      color: #3447AA;
      letter-spacing: 0.6px;
      margin-bottom: 4px;
    }
    .photo-hint {
      font-size: 8.5px;
      line-height: 1.3;
      color: #6B7280;
    }
    .photo-caption {
      margin-top: 4px;
      font-size: 8.5px;
      font-weight: 800;
      text-transform: uppercase;
      color: #374151;
    }
    table.grid-table {
      width: 100%;
      border-collapse: collapse;
    }
    table.grid-table th,
    table.grid-table td {
      border: 1px solid #E5E7EB;
      padding: 5px 8px;
      text-align: left;
      vertical-align: top;
      font-size: 10.5px;
    }
    table.grid-table th {
      background: #F9FAFB;
      color: #4B5563;
      font-weight: 700;
      width: 18%;
    }
    table.grid-table td {
      color: #111827;
      font-weight: 600;
      width: 32%;
    }
    .terms-intro {
      font-size: 9.5px;
      color: #374151;
      background: #F8FAFC;
      border: 1px solid #E5E7EB;
      border-radius: 6px;
      padding: 6px 8px;
      margin-bottom: 6px;
    }
    .term-row {
      display: flex;
      gap: 8px;
      border: 1px solid #E5E7EB;
      border-bottom: none;
      padding: 5px 8px;
      break-inside: avoid;
    }
    .term-row:last-child {
      border-bottom: 1px solid #E5E7EB;
    }
    .term-check {
      width: 16px;
      height: 16px;
      border: 1.5px solid #16A34A;
      background: #DCFCE7;
      color: #15803D;
      font-weight: 900;
      font-size: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 3px;
      flex-shrink: 0;
      margin-top: 2px;
    }
    .term-body {
      flex: 1;
    }
    .term-title {
      font-size: 10px;
      font-weight: 800;
      color: #111827;
      margin-bottom: 1px;
    }
    .term-en {
      font-size: 9px;
      color: #374151;
    }
    .term-bn {
      font-size: 9px;
      color: #4B5563;
      margin-top: 1px;
    }
    .decl-box {
      background: #FBEAEB;
      border: 1px solid #F3C6C8;
      border-radius: 6px;
      padding: 8px 10px;
      margin-top: 8px;
      break-inside: avoid;
    }
    .decl-title {
      font-size: 10px;
      font-weight: 800;
      color: #111827;
      margin-bottom: 3px;
    }
    .decl-text {
      font-size: 9.5px;
      color: #1F2937;
    }
    .applicant-sign-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      margin-top: 12px;
      padding: 8px 10px 4px;
      border: 1px solid #E5E7EB;
      border-radius: 6px;
      background: #FAFAFA;
      break-inside: avoid;
    }
    .sign-meta {
      font-size: 10px;
      color: #374151;
      padding-bottom: 6px;
    }
    .sign-meta-label {
      font-weight: 700;
    }
    .sign-box {
      width: 240px;
      text-align: center;
    }
    .sign-space {
      height: 36px;
    }
    .sign-line {
      border-top: 1.5px solid #374151;
      padding-top: 4px;
    }
    .sign-title {
      font-size: 9.5px;
      font-weight: 800;
      color: #111827;
    }
    .sign-name {
      font-size: 9px;
      color: #4B5563;
    }
    .office-box {
      border: 1px dashed #9CA3AF;
      border-radius: 8px;
      padding: 8px 10px;
      background: #FAFAFA;
    }
    .office-meta-table {
      margin-bottom: 10px;
    }
    .member-id-val {
      font-family: Consolas, 'Courier New', monospace;
      color: #3447AA;
      font-size: 11.5px;
    }
    .stamp-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .stamp-card {
      border: 1px solid #D1D5DB;
      border-radius: 6px;
      background: #FFFFFF;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .stamp-header {
      font-size: 10px;
      display: flex;
      align-items: flex-end;
      gap: 6px;
    }
    .stamp-header .label {
      font-weight: 800;
      color: #374151;
      white-space: nowrap;
    }
    .stamp-header .fill-line {
      flex: 1;
      border-bottom: 1px solid #6B7280;
      min-height: 12px;
    }
    .stamp-space {
      height: 52px;
      margin: 8px 0 6px;
      border: 1px dashed #D1D5DB;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 8.5px;
      color: #9CA3AF;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .stamp-footer {
      border-top: 1px solid #9CA3AF;
      padding-top: 4px;
      text-align: center;
      font-size: 9px;
      font-weight: 700;
      color: #374151;
    }
    .footer-note {
      margin-top: 10px;
      text-align: center;
      font-size: 9px;
      color: #6B7280;
      border-top: 1px solid #E5E7EB;
      padding-top: 6px;
    }
  </style>
</head>
<body>
  <div class="watermark" aria-hidden="true">
    <img src="${escapeHtml(logoSrc)}" alt="" />
  </div>

  <div class="doc-wrap">
    <div class="header">
      <img src="${escapeHtml(logoSrc)}" alt="KPNS Logo" class="logo" />
      <div class="club-info">
        <p class="club-en">${escapeHtml(clubEnglish)}</p>
        <p class="club-bn">${escapeHtml(clubBengali)}</p>
        <div class="club-meta">
          ${escapeHtml(clubAddress)}${regNumber ? ` | Reg No: ${escapeHtml(regNumber)}` : ''}
        </div>
      </div>
      <div class="doc-badge">Membership<br/>Application Form</div>
    </div>

    <div class="meta-bar">
      <div class="meta-item">
        <span class="label">Application Number</span>
        <span class="val app-id">${escapeHtml(app.id)}</span>
      </div>
      <div class="meta-item">
        <span class="label">Applied Date</span>
        <span class="val">${escapeHtml(formatDate(app.appliedDate))}</span>
      </div>
      <div class="meta-item">
        <span class="label">Application Status</span>
        <span class="status-pill ${statusClass}">${escapeHtml(app.status)}</span>
      </div>
    </div>

    <div class="section">
      <div class="section-title">1. Personal Information</div>
      <div class="personal-layout">
        <div class="personal-table-wrap">
          <table class="grid-table">
            <tr>
              <th>Applicant Name</th><td>${escapeHtml(app.name)}</td>
              <th>Father's Name</th><td>${escapeHtml(app.fatherName)}</td>
            </tr>
            <tr>
              <th>WhatsApp No.</th><td>${escapeHtml(app.whatsapp)}</td>
              <th>Alt. Mobile</th><td>${escapeHtml(app.altMobile)}</td>
            </tr>
            <tr>
              <th>Email ID</th><td>${escapeHtml(app.email)}</td>
              <th>Date of Birth</th><td>${escapeHtml(formatDate(app.dob))}</td>
            </tr>
            <tr>
              <th>Blood Group</th><td>${escapeHtml(app.bloodGroup)}</td>
              <th>Aadhaar Number</th><td>${escapeHtml(maskAadhaar(app.aadhaar))}</td>
            </tr>
          </table>
        </div>
        ${applicantPhotoBox}
      </div>
    </div>

    <div class="section">
      <div class="section-title">2. Residential Address Details</div>
      <table class="grid-table">
        <tr>
          <th>House Number</th><td>${escapeHtml(app.houseNumber)}</td>
          <th>Village / Town</th><td>${escapeHtml(app.villageTown)}</td>
        </tr>
        <tr>
          <th>Post Office</th><td>${escapeHtml(app.postOffice)}</td>
          <th>Police Station</th><td>${escapeHtml(app.policeStation)}</td>
        </tr>
        <tr>
          <th>City / Block</th><td>${escapeHtml(app.city)}</td>
          <th>District</th><td>${escapeHtml(app.district || 'Purba Medinipur')}</td>
        </tr>
        <tr>
          <th>State &amp; Country</th><td>${escapeHtml(app.state || 'West Bengal')}, ${escapeHtml(app.country || 'India')}</td>
          <th>Pincode</th><td>${escapeHtml(app.pincode)}</td>
        </tr>
      </table>
    </div>

    <div class="section">
      <div class="section-title">3. Membership Fee &amp; Payment Details</div>
      <table class="grid-table">
        <tr>
          <th>Registration Fee</th><td>₹${escapeHtml(regFee)} (One-time)</td>
          <th>Monthly Fee</th><td>₹${escapeHtml(monthlyFee)} / month</td>
        </tr>
        <tr>
          <th>Subscription Period</th><td>${escapeHtml(subPeriod)} (${escapeHtml(subMonths)} ${subMonths === 1 ? 'month' : 'months'})</td>
          <th>Subscription Subtotal</th><td>₹${escapeHtml(subTotal)}</td>
        </tr>
        <tr>
          <th>Total Payable Amount</th><td><strong>₹${escapeHtml(totalPayable)}</strong></td>
          <th>Payment Method</th><td>${escapeHtml(paymentModeLabel)}</td>
        </tr>
        ${
          app.paymentReference
            ? `<tr><th>UTR / Payment Ref</th><td colspan="3">${escapeHtml(app.paymentReference)}</td></tr>`
            : ''
        }
      </table>
    </div>

    <div class="section-terms">
      <div class="section-title">4. Membership Terms &amp; Conditions / পরিশিষ্ট ঘ — শর্তাবলি</div>
      <div class="terms-intro">
        <strong>All 16 Terms Accepted (✓):</strong> Every applicant must read all terms below and tick the box beside each one.<br/>
        প্রত্যেক আবেদনকারীকে নিচের সব শর্ত পড়ে প্রতিটির পাশের ঘরে টিক (✓) দিতে হবে।
      </div>
      <div>
        ${termsRows}
      </div>
      <div class="decl-box">
        <div class="decl-title">✓ Part 2 — Declaration / ঘোষণা (Accepted by Applicant)</div>
        <div class="decl-text">
          <div>${escapeHtml(MEMBERSHIP_DECLARATION.english)}</div>
          <div style="margin-top:3px;">${escapeHtml(MEMBERSHIP_DECLARATION.bengali)}</div>
        </div>
      </div>
      ${applicantSignatureBlock}
    </div>

    ${officeUseSection}

    <div class="footer-note">
      Digitally generated from KPNS Digital Portal &bull; Application Reference: ${escapeHtml(app.id)} &bull; Generated on ${escapeHtml(formatDate(new Date().toISOString()))}
    </div>
  </div>
</body>
</html>`;
}

export function downloadApplicationPdf(
  app: Application,
  clubSettings?: Partial<ClubSettings>,
  options: ApplicationPdfOptions = {}
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const frameId = 'kpns-application-pdf-frame';
  const existing = document.getElementById(frameId);
  if (existing && existing.parentNode) {
    existing.parentNode.removeChild(existing);
  }

  const iframe = document.createElement('iframe');
  iframe.id = frameId;
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const html = buildApplicationHtml(app, clubSettings, window.location.origin, options);
  const iframeDoc = iframe.contentWindow?.document || iframe.contentDocument;
  if (!iframeDoc || !iframe.contentWindow) return;

  const previousTitle = document.title;
  const pdfTitle = `KPNS-Application-${app.id}`;

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  let printed = false;
  const triggerPrint = () => {
    if (printed || !iframe.contentWindow) return;
    printed = true;
    document.title = pdfTitle;
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => {
      document.title = previousTitle;
    }, 1000);
  };

  // Wait for all images (header logo, watermark logo, optional photo) to finish loading
  const images = Array.from(iframeDoc.querySelectorAll('img')).filter((img) => !img.complete);
  if (images.length > 0) {
    let remaining = images.length;
    const onDone = () => {
      remaining -= 1;
      if (remaining <= 0) triggerPrint();
    };
    images.forEach((img) => {
      img.addEventListener('load', onDone, { once: true });
      img.addEventListener('error', onDone, { once: true });
    });
    setTimeout(triggerPrint, 2000);
  } else {
    setTimeout(triggerPrint, 150);
  }
}
