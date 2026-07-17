const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const handlebars = require('handlebars');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  // Add timeout and connection settings for better error handling
  connectionTimeout: 10000, // 10 seconds
  greetingTimeout: 10000,
  socketTimeout: 10000,
  pool: false, // Disable pooling to avoid connection issues
});

/**
 * Render an email template with variables and language fallback.
 * @param {string} scenario - The template scenario (e.g., 'passwordReset')
 * @param {string} language - Language code (e.g., 'en', 'fa')
 * @param {object} variables - Variables for the template
 * @returns {Promise<string>} Rendered HTML
 */
async function renderEmailTemplate(scenario, language, variables) {
  const templatesDir = path.join(__dirname, '../emailTemplates');
  let templatePath = path.join(templatesDir, `${scenario}.${language}.html`);
  if (!fs.existsSync(templatePath)) {
    // Fallback to English if not found
    templatePath = path.join(templatesDir, `${scenario}.en.html`);
  }
  const templateContent = fs.readFileSync(templatePath, 'utf8');
  const template = handlebars.compile(templateContent);
  return template(variables);
}

/**
 * Send email with improved error handling
 * @param {object} options - Email options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.html - HTML content
 * @param {string} options.text - Plain text content
 * @returns {Promise<object>} Email send result
 */
async function sendEmail(options) {
  try {
    // Verify transporter configuration
    if (!transporter) {
      throw new Error('Email transporter not configured');
    }
    
    // Verify SMTP settings
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      throw new Error('SMTP configuration incomplete');
    }
    
    const result = await transporter.sendMail({
      from: process.env.SMTP_FROM || 'no-reply@yourdomain.com',
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
    
    console.log('[EMAIL] Email sent successfully to:', options.to);
    return result;
  } catch (error) {
    console.error('[EMAIL] Email sending failed:', {
      error: error.message,
      code: error.code,
      command: error.command,
      responseCode: error.responseCode,
      response: error.response
    });
    
    // Provide more specific error messages
    let errorMessage = 'Email sending failed';
    if (error.code === 'ECONNECTION' || error.code === 'ETIMEDOUT') {
      errorMessage = 'Email server connection failed - check internet connection';
    } else if (error.code === 'EAUTH') {
      errorMessage = 'Email authentication failed - check SMTP credentials';
    } else if (error.code === 'ENOTFOUND') {
      errorMessage = 'Email server not found - check SMTP host configuration';
    }
    
    throw new Error(errorMessage);
  }
}

module.exports.sendEmail = sendEmail;
module.exports.renderEmailTemplate = renderEmailTemplate; 