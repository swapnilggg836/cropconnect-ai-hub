const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/User');

dotenv.config();

const checkUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/cropconnect');
        console.log('Connected to MongoDB');

        const roles = ['farmer', 'labor', 'doctor', 'shop', 'transporter'];
        const counts = {};

        for (const role of roles) {
            counts[role] = await User.countDocuments({ role });
        }

        counts.total = await User.countDocuments();

        console.log('User counts:', JSON.stringify(counts, null, 2));

        const farmers = await User.find({ role: 'farmer' }).limit(5);
        console.log('Sample farmers:', JSON.stringify(farmers, null, 2));

        await mongoose.connection.close();
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

checkUsers();
