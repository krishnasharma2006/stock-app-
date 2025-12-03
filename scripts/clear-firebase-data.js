const admin = require('firebase-admin');

// Initialize Firebase Admin
const serviceAccount = {
  // You'll need to add your service account key here
  // For now, we'll use the existing config
};

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://artisanstock-21dc6-default-rtdb.firebaseio.com"
});

const auth = admin.auth();
const db = admin.firestore();

async function clearAllUserData() {
  console.log('🗑️ Starting to clear all user data from Firebase...');
  
  try {
    // 1. Delete all users from Authentication
    console.log('📧 Clearing Firebase Authentication users...');
    const listUsers = await auth.listUsers();
    const deletePromises = listUsers.users.map(user => auth.deleteUser(user.uid));
    await Promise.all(deletePromises);
    console.log(`✅ Deleted ${listUsers.users.length} users from Authentication`);

    // 2. Delete all user documents from Firestore
    console.log('📄 Clearing user documents from Firestore...');
    const usersSnapshot = await db.collection('users').get();
    const userDeletePromises = usersSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(userDeletePromises);
    console.log(`✅ Deleted ${usersSnapshot.size} user documents`);

    // 3. Delete all invites
    console.log('📨 Clearing invite documents...');
    const invitesSnapshot = await db.collection('invites').get();
    const inviteDeletePromises = invitesSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(inviteDeletePromises);
    console.log(`✅ Deleted ${invitesSnapshot.size} invite documents`);

    // 4. Delete all stores and their data
    console.log('🏪 Clearing store data...');
    const storesSnapshot = await db.collection('stores').get();
    const storeDeletePromises = [];
    
    for (const storeDoc of storesSnapshot.docs) {
      // Delete items in each store
      const itemsSnapshot = await storeDoc.ref.collection('items').get();
      const itemDeletePromises = itemsSnapshot.docs.map(doc => doc.ref.delete());
      storeDeletePromises.push(...itemDeletePromises);
      
      // Delete the store document
      storeDeletePromises.push(storeDoc.ref.delete());
    }
    
    await Promise.all(storeDeletePromises);
    console.log(`✅ Deleted ${storesSnapshot.size} stores and their items`);

    console.log('🎉 All user data cleared successfully!');
    console.log('📧 All emails are now available for registration again.');
    
  } catch (error) {
    console.error('❌ Error clearing data:', error);
  }
}

// Run the clearing function
clearAllUserData().then(() => {
  console.log('✅ Data clearing completed');
  process.exit(0);
}).catch(error => {
  console.error('❌ Script failed:', error);
  process.exit(1);
});