import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';
import Category from './models/Category.js';
import Product from './models/Product.js';

async function seedDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Error: MONGODB_URI is not set in environment variables.');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB for seeding...');

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@inventory.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'System Administrator',
      email: adminEmail,
      password: adminPassword,
      phone: '+1 (555) 210-8840',
      address: '420 Industrial Way, Suite 300, Austin, TX 78701',
      role: 'admin',
      isVerified: true,
      isActive: true,
    });
    console.log(`Created verified Admin account: ${adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }

  const categoryDefs = [
    {
      name: 'Workstation Hardware',
      description: 'Machined input devices, ergonomic mounts, and precision desk infrastructure.',
    },
    {
      name: 'Precision Metrology',
      description: 'Calibrated measurement instruments, digital calipers, and inspection trays.',
    },
    {
      name: 'Studio Lighting',
      description: 'Architectural LED task illumination with high-CRI neutral output.',
    },
    {
      name: 'Connectivity & Power',
      description: 'Thunderbolt workstation docks, braided bus cables, and power hubs.',
    },
  ];

  const categoryMap = new Map();
  for (const def of categoryDefs) {
    let cat = await Category.findOne({ name: def.name });
    if (!cat) {
      cat = await Category.create(def);
      console.log(`Created category: ${def.name}`);
    }
    categoryMap.set(def.name, cat._id);
  }

  const productDefs = [
    {
      name: 'Kestrel CNC-75 Mechanical Keyboard',
      description:
        'Bead-blasted 6063 anodized aluminum chassis with gasket-mounted tactile switches, double-shot PBT slate keycaps, and detachable braided USB-C interconnect.',
      price: 249.0,
      quantity: 28,
      category: categoryMap.get('Workstation Hardware'),
      imageUrl: '/src/assets/images/prod_mechanical_keyboard_1797570596898.jpg',
    },
    {
      name: 'Arc M1 Articulated Monitor Arm',
      description:
        'Counterbalanced gas-spring VESA mount machined from matte charcoal aluminum with integrated internal cable routing and tool-free tension calibration.',
      price: 185.0,
      quantity: 14,
      category: categoryMap.get('Workstation Hardware'),
      imageUrl: '/src/assets/images/prod_monitor_arm_1797570594822.jpg',
    },
    {
      name: 'Digimatic 150mm Precision Caliper Kit',
      description:
        'Hardened stainless steel digital vernier caliper with 0.01mm resolution, zero-drift capacitive encoder, and CNC-milled billet aluminum storage tray.',
      price: 164.5,
      quantity: 9,
      category: categoryMap.get('Precision Metrology'),
      imageUrl: '/src/assets/images/prod_precision_caliper_1797570597328.jpg',
    },
    {
      name: 'Atelier Brass & Matte Task Lamp',
      description:
        'Dual-articulated architectural luminaire with 97 CRI warm-neutral LED bar, machined brass friction hinges, and weighted cast-iron base.',
      price: 310.0,
      quantity: 6,
      category: categoryMap.get('Studio Lighting'),
      imageUrl: '/src/assets/images/prod_task_lamp_1797570596600.jpg',
    },
    {
      name: 'Vektor Thunderbolt 4 Workstation Dock',
      description:
        'Milled silver aluminum 11-port expansion hub delivering 96W host power delivery, dual 4K display output, UHS-II SD reader, and 40Gbps throughput.',
      price: 279.0,
      quantity: 21,
      category: categoryMap.get('Connectivity & Power'),
      imageUrl: '/src/assets/images/prod_thunderbolt_dock_1797570596580.jpg',
    },
    {
      name: 'Merino Acoustic Desk Pad & Tray Set',
      description:
        'Dense 4mm German merino wool felt work surface paired with an anodized aluminum pen and hardware catchall tray.',
      price: 88.0,
      quantity: 42,
      category: categoryMap.get('Workstation Hardware'),
      imageUrl: '/src/assets/images/hero_workspace_equipment_1797570595816.jpg',
    },
  ];

  for (const prod of productDefs) {
    const exists = await Product.findOne({ name: prod.name });
    if (!exists) {
      await Product.create(prod);
      console.log(`Created product: ${prod.name}`);
    }
  }

  console.log('Seed completed successfully.');
  await mongoose.disconnect();
}

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
