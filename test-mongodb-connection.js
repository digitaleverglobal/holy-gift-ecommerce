const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://holy-gift:H24yxiJLN16mRlxq@cluster0.ojk2fps.mongodb.net/holy-gift?retryWrites=true&w=majority&appName=Cluster0';

console.log('Testing MongoDB connection...');
console.log('URI:', MONGODB_URI.replace(/:([^:@]{1,10})@/, ':****@'));

const options = {
  serverSelectionTimeoutMS: 30000,
  socketTimeoutMS: 45000,
  family: 4,
};

mongoose.connect(MONGODB_URI, options)
  .then(() => {
    console.log('✅ Successfully connected to MongoDB!');
    console.log('Connection state:', mongoose.connection.readyState);
    return mongoose.connection.db.admin().ping();
  })
  .then(() => {
    console.log('✅ Database ping successful!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Connection failed:');
    console.error('Error:', error.message);

    if (error.message.includes('querySrv') || error.message.includes('ECONNREFUSED')) {
      console.log('\n🔧 Troubleshooting steps:');
      console.log('1. Check your internet connection');
      console.log('2. Disable VPN/Proxy if enabled');
      console.log('3. Verify IP whitelist in MongoDB Atlas');
      console.log('4. Try using a different network');
      console.log('5. Check if firewall is blocking MongoDB ports');
    }

    process.exit(1);
  });
