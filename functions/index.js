const functions = require('firebase-functions')
const admin = require('firebase-admin')

admin.initializeApp()

// Email sending function for staff invitations
exports.sendStaffInviteEmail = functions.https.onCall(async (data, context) => {
  // Check if user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError('failed-precondition', 'The function must be called while authenticated.')
  }

  const { email, inviteCode, organizationName, senderName } = data

  if (!email || !inviteCode || !organizationName) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing required fields.')
  }

  try {
    // For now, we'll use a simple email service
    // You can replace this with SendGrid, Nodemailer, or other email services
    
    // Simple console log for testing (replace with actual email service)
    console.log(`
      ==============================================
      📧 STAFF INVITATION EMAIL
      ==============================================
      To: ${email}
      Subject: You're Invited to Join ${organizationName}
      
      Hello,
      
      ${senderName} has invited you to join ${organizationName} as a staff member.
      
      Your invitation code is: ${inviteCode}
      
      To get started:
      1. Go to the Stock App registration page
      2. Select "Staff Member" as your role
      3. Enter this invitation code: ${inviteCode}
      4. Complete your registration
      
      Welcome to the team!
      
      Best regards,
      Stock App Team
      ==============================================
    `)

    // For production, replace the above with actual email sending code like:
    /*
    const sgMail = require('@sendgrid/mail')
    sgMail.setApiKey(process.env.SENDGRID_API_KEY)
    
    const msg = {
      to: email,
      from: 'noreply@yourapp.com',
      subject: `You're Invited to Join ${organizationName}`,
      html: `
        <h2>Welcome to ${organizationName}!</h2>
        <p>${senderName} has invited you to join as a staff member.</p>
        <p><strong>Your invitation code is: ${inviteCode}</strong></p>
        <p>To get started:</p>
        <ol>
          <li>Go to the Stock App registration page</li>
          <li>Select "Staff Member" as your role</li>
          <li>Enter this invitation code: ${inviteCode}</li>
          <li>Complete your registration</li>
        </ol>
      `
    }
    
    await sgMail.send(msg)
    */

    return { success: true, message: 'Invitation email sent successfully' }
  } catch (error) {
    console.error('Error sending email:', error)
    throw new functions.https.HttpsError('internal', 'Failed to send invitation email.')
  }
})

// Example Cloud Function: triggers when an item's quantity is updated.
exports.lowStockAlert = functions.firestore
  .document('locations/{locationId}/items/{itemId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data() || {}
    const after = change.after.data() || {}

    const prevQty = before.quantity || 0
    const newQty = after.quantity || 0
    const threshold = after.lowStockThreshold || 5

    if (newQty < threshold && prevQty >= threshold) {
      // Here you could integrate Twilio/WhatsApp or FCM.
      console.log(`Item ${context.params.itemId} at location ${context.params.locationId} is low: ${newQty}`)
    }

    return null
  })
