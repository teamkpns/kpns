import { Application, ClubSettings } from '@/types';
import { MEMBERSHIP_DECLARATION, MEMBERSHIP_TERMS } from '@/lib/membership-terms';
import { calculateMembershipFeeBreakdown, formatDate, maskAadhaar } from '@/lib/utils';
import { DEFAULT_CLUB_SETTINGS } from '@/lib/constants';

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
  origin: string = ''
): string {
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

  const statusColor =
    app.status === 'APPROVED'
      ? '#16A34A'
      : app.status === 'REJECTED'
        ? '#DC2626'
        : '#D97706';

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

  const approvalBlock =
    app.status === 'APPROVED'
      ? `
        <div class="section">
          <div class="section-title">5. Official Membership Approval Details</div>
          <table class="grid-table">
            <tr>
              <th>Member ID</th><td>${escapeHtml(app.memberId)}</td>
              <th>Form No.</th><td>${escapeHtml(app.fromNo)}</td>
            </tr>
            <tr>
              <th>Admission Date</th><td>${escapeHtml(formatDate(app.admissionDate))}</td>
              <th>User ID</th><td>${escapeHtml(app.userId)}</td>
            </tr>
          </table>
        </div>
      `
      : `
        <div class="section office-box">
          <div class="section-title">5. For Executive Committee / Office Use Only</div>
          <div class="office-grid">
            <div><span class="label">Application Received On:</span> ${escapeHtml(formatDate(app.appliedDate))}</div>
            <div><span class="label">Payment Verified By:</span> ___________________________</div>
            <div><span class="label">Assigned Member ID:</span> ___________________________</div>
            <div><span class="label">Secretary / President Signature:</span> _________________</div>
          </div>
        </div>
      `;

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
    .doc-wrap {
      width: 100%;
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
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 800;
      color: #FFFFFF;
      background: ${statusColor};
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
    .office-box {
      border: 1px dashed #9CA3AF;
      border-radius: 8px;
      padding: 8px 10px;
      background: #FAFAFA;
    }
    .office-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 16px;
      font-size: 10px;
      padding-top: 4px;
    }
    .office-grid .label {
      font-weight: 700;
      color: #4B5563;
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
        <span class="status-pill">${escapeHtml(app.status)}</span>
      </div>
    </div>

    <div class="section">
      <div class="section-title">1. Personal Information</div>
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
    </div>

    ${approvalBlock}

    <div class="footer-note">
      Digitally generated from KPNS Digital Portal &bull; Application Reference: ${escapeHtml(app.id)} &bull; Generated on ${escapeHtml(formatDate(new Date().toISOString()))}
    </div>
  </div>
</body>
</html>`;
}

export function downloadApplicationPdf(
  app: Application,
  clubSettings?: Partial<ClubSettings>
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

  const html = buildApplicationHtml(app, clubSettings, window.location.origin);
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

  // Wait for logo image to finish loading (with 1500ms safeguard)
  const logoImg = iframeDoc.querySelector('img');
  if (logoImg && !logoImg.complete) {
    logoImg.addEventListener('load', triggerPrint, { once: true });
    logoImg.addEventListener('error', triggerPrint, { once: true });
    setTimeout(triggerPrint, 1500);
  } else {
    setTimeout(triggerPrint, 150);
  }
}
