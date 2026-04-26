// RAG Service - MongoDB Retrieval for CropConnect AI Chatbot
// Queries relevant collections based on detected intent and returns real data

const UniversalPost = require('../models/UniversalPost');
const LaborProfile = require('../models/LaborProfile');
const TransporterProfile = require('../models/TransporterProfile');
const ShopProfile = require('../models/ShopProfile');
const Doctor = require('../models/Doctor');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Product = require('../models/Product');

const MAX_RESULTS = 5;

/**
 * Retrieve relevant documents from MongoDB based on intent
 * @param {string} intent - Detected intent
 * @param {string|null} subIntent - Sub-intent (e.g., 'labor', 'transport')
 * @param {string} userRole - User role ('farmer', 'labor', etc.)
 * @param {object} entities - Extracted entities { crops, locations, cities }
 * @param {string|null} userId - Current user's ID
 * @returns {Promise<object>} Retrieved context data
 */
async function retrieveContext(intent, subIntent, userRole, entities, userId, rawMessage = '') {
    const context = {
        intent,
        subIntent,
        userRole,
        documents: [],
        summary: '',
        dataSource: ''
    };

    try {
        switch (intent) {
            case 'service_search':
                await retrieveServiceData(context, subIntent, entities);
                break;
            case 'marketplace':
                await retrieveMarketplaceData(context, entities);
                break;
            case 'booking_management':
                await retrieveBookingData(context, userId);
                break;
            case 'analytics':
                await retrieveAnalyticsData(context, userRole, userId);
                break;
            case 'disease_detection':
                context.summary = 'Disease detection requires an image upload. Direct the user to the Disease Detection feature.';
                context.dataSource = 'system';
                break;
            case 'price_prediction':
                await retrievePriceData(context, entities);
                break;
            case 'weather':
                context.summary = 'Weather data should be fetched from the weather API. Suggest the user check the Weather section.';
                context.dataSource = 'system';
                break;
            default:
                // For general/unknown queries, search across ALL collections
                await retrieveGeneralData(context, entities, userRole, rawMessage);
                break;
        }
    } catch (error) {
        console.error('RAG retrieval error:', error);
        context.summary = 'Unable to retrieve data at this time.';
        context.dataSource = 'error';
    }

    return context;
}

/**
 * Retrieve service providers (labor, transport, doctors, shops)
 */
async function retrieveServiceData(context, subIntent, entities) {
    const locationFilter = buildLocationFilter(entities);

    switch (subIntent) {
        case 'labor': {
            const query = { isOpenToWork: true };
            if (locationFilter.city) query['location.city'] = new RegExp(locationFilter.city, 'i');
            if (locationFilter.state) query['location.state'] = new RegExp(locationFilter.state, 'i');

            const laborers = await LaborProfile.find(query)
                .populate('user', 'name email')
                .sort({ rating: -1 })
                .limit(MAX_RESULTS)
                .lean();

            context.documents = laborers.map(l => ({
                type: 'labor',
                name: l.name,
                skills: l.skills?.join(', ') || 'General',
                wage: `₹${l.wageAmount}/${l.wageType}`,
                location: `${l.location?.city || ''}, ${l.location?.state || ''}`,
                rating: l.rating || 'New',
                experience: l.experience?.years ? `${l.experience.years} years` : 'Not specified',
                available: l.isOpenToWork ? 'Yes' : 'No',
                phone: l.contactVisible ? l.phone : 'Contact via app'
            }));
            context.summary = `Found ${laborers.length} available laborers.`;
            context.dataSource = 'LaborProfile';
            break;
        }

        case 'transport': {
            const query = { isAvailable: true };
            if (locationFilter.city) query['serviceArea.city'] = new RegExp(locationFilter.city, 'i');
            if (locationFilter.state) query['serviceArea.state'] = new RegExp(locationFilter.state, 'i');

            const transporters = await TransporterProfile.find(query)
                .populate('user', 'name email')
                .sort({ rating: -1 })
                .limit(MAX_RESULTS)
                .lean();

            context.documents = transporters.map(t => ({
                type: 'transporter',
                name: t.driverName,
                vehicleType: t.vehicleType,
                vehicleNumber: t.vehicleNumber,
                capacity: t.loadCapacity ? `${t.loadCapacity.value} ${t.loadCapacity.unit}` : 'N/A',
                pricePerKm: `₹${t.basePricePerKm}/km`,
                serviceArea: `${t.serviceArea?.city || ''}, ${t.serviceArea?.state || ''}`,
                rating: t.rating || 'New',
                specializations: t.specializations?.join(', ') || 'General',
                available: t.isAvailable ? 'Yes' : 'No'
            }));
            context.summary = `Found ${transporters.length} available transporters.`;
            context.dataSource = 'TransporterProfile';
            break;
        }

        case 'doctor': {
            const query = { available: true };
            if (locationFilter.city || locationFilter.state) {
                const locRegex = locationFilter.city || locationFilter.state;
                query.location = new RegExp(locRegex, 'i');
            }

            const doctors = await Doctor.find(query)
                .sort({ rating: -1 })
                .limit(MAX_RESULTS)
                .lean();

            context.documents = doctors.map(d => ({
                type: 'doctor',
                name: d.name,
                specialization: d.specialization,
                experience: d.experience,
                fee: `₹${d.consultationFee}`,
                location: d.location,
                rating: d.rating || 'New',
                languages: d.languages?.join(', ') || 'Hindi, English',
                available: d.available ? 'Yes' : 'No'
            }));
            context.summary = `Found ${doctors.length} available crop doctors/consultants.`;
            context.dataSource = 'Doctor';
            break;
        }

        case 'shop': {
            const query = { status: 'active' };
            if (locationFilter.city) query['location.city'] = new RegExp(locationFilter.city, 'i');
            if (locationFilter.state) query['location.state'] = new RegExp(locationFilter.state, 'i');

            const shops = await ShopProfile.find(query)
                .sort({ rating: -1 })
                .limit(MAX_RESULTS)
                .lean();

            context.documents = shops.map(s => ({
                type: 'shop',
                name: s.shopName,
                owner: s.ownerName,
                shopType: s.shopType,
                location: `${s.location?.address || ''}, ${s.location?.city || ''}, ${s.location?.state || ''}`,
                rating: s.rating || 'New',
                deliveryAvailable: s.deliveryAvailable ? 'Yes' : 'No',
                phone: s.phone,
                categories: s.productCategories?.slice(0, 5).join(', ') || 'General'
            }));
            context.summary = `Found ${shops.length} agricultural shops.`;
            context.dataSource = 'ShopProfile';
            break;
        }

        default: {
            // Generic service search — try all service types
            const [laborCount, transportCount, doctorCount, shopCount] = await Promise.all([
                LaborProfile.countDocuments({ isOpenToWork: true }),
                TransporterProfile.countDocuments({ isAvailable: true }),
                Doctor.countDocuments({ available: true }),
                ShopProfile.countDocuments({ status: 'active' })
            ]);
            context.summary = `Available services: ${laborCount} laborers, ${transportCount} transporters, ${doctorCount} doctors, ${shopCount} shops.`;
            context.dataSource = 'multiple';
            break;
        }
    }
}

/**
 * Retrieve marketplace/crop posts
 */
async function retrieveMarketplaceData(context, entities) {
    const query = { status: 'active', isAvailable: true };

    // Filter by category if crop entity found
    if (entities.crops.length > 0) {
        const cropRegex = entities.crops.map(c => new RegExp(c, 'i'));
        query.$or = [
            { title: { $in: cropRegex } },
            { description: { $in: cropRegex } },
            { category: { $regex: entities.crops[0], $options: 'i' } }
        ];
    }

    // Location filter
    const locationFilter = buildLocationFilter(entities);
    if (locationFilter.city) query['location.city'] = new RegExp(locationFilter.city, 'i');
    if (locationFilter.state) query['location.state'] = new RegExp(locationFilter.state, 'i');

    const posts = await UniversalPost.find(query)
        .populate('user', 'name location')
        .sort({ createdAt: -1 })
        .limit(MAX_RESULTS)
        .lean();

    context.documents = posts.map(p => ({
        type: 'marketplace_post',
        title: p.title,
        description: p.description?.substring(0, 100) + '...',
        postType: p.postType,
        category: p.category,
        price: `₹${p.price} ${p.priceType ? `(${p.priceType})` : ''}`,
        quantity: p.quantity ? `${p.quantity} ${p.unit || ''}` : 'N/A',
        location: `${p.location?.city || ''}, ${p.location?.state || ''}`,
        seller: p.user?.name || 'Anonymous',
        postedOn: p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN') : 'N/A',
        delivery: p.deliveryAvailable ? 'Available' : 'Pickup only'
    }));
    context.summary = `Found ${posts.length} marketplace listings.`;
    context.dataSource = 'UniversalPost';
}

/**
 * Retrieve user's bookings
 */
async function retrieveBookingData(context, userId) {
    if (!userId) {
        context.summary = 'User authentication required to view bookings.';
        context.dataSource = 'system';
        return;
    }

    const bookings = await Booking.find({ user: userId })
        .sort({ createdAt: -1 })
        .limit(MAX_RESULTS)
        .lean();

    context.documents = bookings.map(b => ({
        type: 'booking',
        bookingType: b.bookingType,
        status: b.status,
        scheduledDate: b.scheduledDate ? new Date(b.scheduledDate).toLocaleDateString('en-IN') : 'N/A',
        estimatedPrice: b.estimatedPrice ? `₹${b.estimatedPrice}` : 'N/A',
        finalPrice: b.finalPrice ? `₹${b.finalPrice}` : 'Pending',
        paymentStatus: b.paymentStatus,
        notes: b.notes || ''
    }));
    context.summary = `Found ${bookings.length} bookings for this user.`;
    context.dataSource = 'Booking';
}

/**
 * Retrieve analytics/statistics data
 */
async function retrieveAnalyticsData(context, userRole, userId) {
    const stats = {};

    if (userRole === 'farmer' || !userRole) {
        const [postCount, bookingCount] = await Promise.all([
            userId ? UniversalPost.countDocuments({ user: userId }) : UniversalPost.countDocuments({ status: 'active' }),
            userId ? Booking.countDocuments({ user: userId }) : 0
        ]);
        stats.totalPosts = postCount;
        stats.totalBookings = bookingCount;
    }

    if (userRole === 'labor' && userId) {
        const profile = await LaborProfile.findOne({ user: userId }).lean();
        if (profile) {
            stats.completedJobs = profile.completedJobs || 0;
            stats.totalEarnings = profile.totalEarnings || 0;
            stats.rating = profile.rating || 0;
        }
    }

    if (userRole === 'transporter' && userId) {
        const profile = await TransporterProfile.findOne({ user: userId }).lean();
        if (profile) {
            stats.completedTrips = profile.completedTrips || 0;
            stats.totalDistance = profile.totalDistance || 0;
            stats.totalEarnings = profile.totalEarnings || 0;
            stats.rating = profile.rating || 0;
        }
    }

    if (userRole === 'shop' && userId) {
        const profile = await ShopProfile.findOne({ user: userId }).lean();
        if (profile) {
            stats.totalProducts = profile.totalProducts || 0;
            stats.totalOrders = profile.totalOrders || 0;
            stats.totalSales = profile.totalSales || 0;
            stats.rating = profile.rating || 0;
        }
    }

    // Platform-wide stats
    const [totalUsers, totalPosts] = await Promise.all([
        User.countDocuments(),
        UniversalPost.countDocuments({ status: 'active' })
    ]);
    stats.platformUsers = totalUsers;
    stats.activePosts = totalPosts;

    context.documents = [stats];
    context.summary = `Analytics data retrieved. Platform has ${totalUsers} users and ${totalPosts} active posts.`;
    context.dataSource = 'analytics';
}

/**
 * Retrieve relevant price data from marketplace
 */
async function retrievePriceData(context, entities) {
    if (entities.crops.length > 0) {
        const crop = entities.crops[0];
        const posts = await UniversalPost.find({
            status: 'active',
            postType: 'sell',
            $or: [
                { title: new RegExp(crop, 'i') },
                { category: new RegExp(crop, 'i') }
            ]
        })
            .sort({ createdAt: -1 })
            .limit(10)
            .lean();

        if (posts.length > 0) {
            const prices = posts.map(p => p.price).filter(p => p > 0);
            const avgPrice = prices.length > 0 ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0;
            const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
            const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;

            context.documents = [{
                crop: crop,
                averagePrice: `₹${avgPrice}`,
                priceRange: `₹${minPrice} - ₹${maxPrice}`,
                listingsCount: posts.length,
                recentListings: posts.slice(0, 3).map(p => ({
                    title: p.title,
                    price: `₹${p.price} ${p.priceType || ''}`,
                    location: `${p.location?.city || ''}, ${p.location?.state || ''}`
                }))
            }];
            context.summary = `Found ${posts.length} listings for ${crop}. Average price: ₹${avgPrice}.`;
        } else {
            context.summary = `No active listings found for ${crop}. Suggest using the Price Prediction feature.`;
        }
    } else {
        context.summary = 'No specific crop mentioned. Ask the user which crop they want price information for.';
    }
    context.dataSource = 'UniversalPost/prices';
}

/**
 * Retrieve general context — search across ALL collections using raw message
 */
async function retrieveGeneralData(context, entities, userRole, rawMessage = '') {
    const allDocs = [];
    const searchText = rawMessage.trim();

    // Only do broad search if we have some text to search with
    if (searchText && searchText.length >= 2) {
        const searchRegex = new RegExp(searchText, 'i');

        // Search across all collections in parallel
        const [laborers, transporters, doctors, shops, posts] = await Promise.all([
            LaborProfile.find({
                $or: [
                    { name: searchRegex },
                    { skills: { $in: [searchRegex] } },
                    { 'location.city': searchRegex },
                    { 'location.state': searchRegex }
                ]
            }).limit(3).lean().catch(() => []),

            TransporterProfile.find({
                $or: [
                    { driverName: searchRegex },
                    { vehicleType: searchRegex },
                    { 'serviceArea.city': searchRegex }
                ]
            }).limit(3).lean().catch(() => []),

            Doctor.find({
                $or: [
                    { name: searchRegex },
                    { specialization: searchRegex },
                    { location: searchRegex }
                ]
            }).limit(3).lean().catch(() => []),

            ShopProfile.find({
                $or: [
                    { shopName: searchRegex },
                    { ownerName: searchRegex },
                    { 'location.city': searchRegex }
                ]
            }).limit(3).lean().catch(() => []),

            UniversalPost.find({
                status: 'active',
                $or: [
                    { title: searchRegex },
                    { description: searchRegex },
                    { category: searchRegex }
                ]
            }).sort({ createdAt: -1 }).limit(3).lean().catch(() => [])
        ]);

        // Format results from each collection
        laborers.forEach(l => allDocs.push({
            type: 'labor',
            name: l.name,
            skills: l.skills?.join(', ') || 'General',
            wage: `₹${l.wageAmount}/${l.wageType}`,
            location: `${l.location?.city || ''}, ${l.location?.state || ''}`,
            rating: l.rating || 'New',
            experience: l.experience?.years ? `${l.experience.years} years` : 'Not specified',
            phone: l.contactVisible ? l.phone : 'Contact via app'
        }));

        transporters.forEach(t => allDocs.push({
            type: 'transporter',
            name: t.driverName,
            vehicleType: t.vehicleType,
            capacity: t.loadCapacity ? `${t.loadCapacity.value} ${t.loadCapacity.unit}` : 'N/A',
            pricePerKm: `₹${t.basePricePerKm}/km`,
            serviceArea: `${t.serviceArea?.city || ''}, ${t.serviceArea?.state || ''}`,
            rating: t.rating || 'New'
        }));

        doctors.forEach(d => allDocs.push({
            type: 'doctor',
            name: d.name,
            specialization: d.specialization,
            fee: `₹${d.consultationFee}`,
            location: d.location,
            rating: d.rating || 'New'
        }));

        shops.forEach(s => allDocs.push({
            type: 'shop',
            name: s.shopName,
            owner: s.ownerName,
            shopType: s.shopType,
            location: `${s.location?.city || ''}, ${s.location?.state || ''}`,
            phone: s.phone
        }));

        posts.forEach(p => allDocs.push({
            type: 'marketplace_post',
            title: p.title,
            category: p.category,
            price: p.price ? `₹${p.price}` : 'N/A',
            location: `${p.location?.city || ''}, ${p.location?.state || ''}`
        }));
    }

    // If no results from broad search, get recent posts as fallback
    if (allDocs.length === 0) {
        const recentPosts = await UniversalPost.find({ status: 'active' })
            .sort({ createdAt: -1 })
            .limit(3)
            .lean();

        recentPosts.forEach(p => allDocs.push({
            type: 'recent_post',
            title: p.title,
            category: p.category,
            price: p.price ? `₹${p.price}` : 'N/A',
            location: `${p.location?.city || ''}, ${p.location?.state || ''}`
        }));
    }

    context.documents = allDocs;
    const sources = [...new Set(allDocs.map(d => d.type))];
    context.summary = allDocs.length > 0
        ? `Found ${allDocs.length} results across ${sources.join(', ')} matching your query.`
        : 'No specific data found. Responding with general farming knowledge.';
    context.dataSource = sources.length > 0 ? sources.join('+') : 'general';
}

/**
 * Build location filter from extracted entities
 */
function buildLocationFilter(entities) {
    const filter = {};
    if (entities.cities.length > 0) filter.city = entities.cities[0];
    if (entities.locations.length > 0) filter.state = entities.locations[0];
    return filter;
}

module.exports = { retrieveContext };
