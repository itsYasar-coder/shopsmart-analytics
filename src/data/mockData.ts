import type {
  Category,
  Customer,
  NotificationItem,
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductStatus,
  SalesChannel,
} from '../types'
import { addDays, addMonths, diffDays, parseDate, startOfDay, startOfMonth, toDateKey } from '../lib/date'

export const CHART_COLORS = ['#2563eb', '#8b5cf6', '#14b8a6', '#f59e0b', '#f43f5e', '#0ea5e9']

export const categories: Category[] = [
  {
    id: 'cat-electronics',
    name: 'Electronics',
    slug: 'electronics',
    description: 'Audio, smart devices and everyday tech',
    color: '#2563eb',
    softColor: '#eaf1ff',
    icon: 'electronics',
  },
  {
    id: 'cat-fashion',
    name: 'Fashion',
    slug: 'fashion',
    description: 'Apparel, footwear and accessories',
    color: '#8b5cf6',
    softColor: '#f3edff',
    icon: 'fashion',
  },
  {
    id: 'cat-home',
    name: 'Home Appliances',
    slug: 'home-appliances',
    description: 'Smart home and kitchen essentials',
    color: '#14b8a6',
    softColor: '#e7f8f6',
    icon: 'home',
  },
  {
    id: 'cat-books',
    name: 'Books',
    slug: 'books',
    description: 'Business, self-growth and analytics titles',
    color: '#f59e0b',
    softColor: '#fff6e6',
    icon: 'books',
  },
]

type ProductSeed = {
  name: string
  sku: string
  category: Product['category']
  price: number
  cost: number
  stock: number
  status: ProductStatus
}

const productSeeds: ProductSeed[] = [
  { name: 'boAt Rockerz 450 Bluetooth Headphones', sku: 'ELC-AWH-001', category: 'Electronics', price: 1499, cost: 690, stock: 142, status: 'Active' },
  { name: 'Samsung 43" Crystal 4K Smart TV', sku: 'ELC-NTV-002', category: 'Electronics', price: 25990, cost: 18400, stock: 28, status: 'Active' },
  { name: 'Redmi Watch 5 Lite Smart Watch', sku: 'ELC-PSW-003', category: 'Electronics', price: 2999, cost: 1780, stock: 64, status: 'Active' },
  { name: 'HP 65W USB-C Fast Charger', sku: 'ELC-VFC-004', category: 'Electronics', price: 1199, cost: 520, stock: 310, status: 'Active' },
  { name: 'JBL Go 3 Portable Speaker', sku: 'ELC-EBS-005', category: 'Electronics', price: 2799, cost: 1540, stock: 0, status: 'Out of Stock' },
  { name: 'Portronics My Buddy K Laptop Stand', sku: 'ELC-OLS-006', category: 'Electronics', price: 999, cost: 460, stock: 23, status: 'Active' },
  { name: 'Wrangler Denim Jacket', sku: 'FSH-UDJ-007', category: 'Fashion', price: 2499, cost: 1150, stock: 87, status: 'Active' },
  { name: 'Jockey Cotton Round Neck T-Shirt', sku: 'FSH-ECT-008', category: 'Fashion', price: 649, cost: 258, stock: 420, status: 'Active' },
  { name: 'Nike Revolution 7 Running Shoes', sku: 'FSH-SRS-009', category: 'Fashion', price: 3695, cost: 1850, stock: 96, status: 'Active' },
  { name: 'Wildcraft Voyager Backpack', sku: 'FSH-MLB-010', category: 'Fashion', price: 1899, cost: 920, stock: 41, status: 'Active' },
  { name: 'Titan Neo Analog Watch', sku: 'FSH-LAW-011', category: 'Fashion', price: 5495, cost: 2750, stock: 17, status: 'Low Stock' },
  { name: 'Biba Silk Blend Scarf', sku: 'FSH-ASS-012', category: 'Fashion', price: 899, cost: 360, stock: 74, status: 'Active' },
  { name: 'Philips AC1215 Air Purifier', sku: 'HOM-BAP-013', category: 'Home Appliances', price: 10990, cost: 6890, stock: 32, status: 'Active' },
  { name: 'Prestige Iris Plus Mixer Grinder', sku: 'HOM-CMG-014', category: 'Home Appliances', price: 3295, cost: 1890, stock: 58, status: 'Active' },
  { name: 'Whirlpool 190L Direct-Cool Fridge', sku: 'HOM-FMF-015', category: 'Home Appliances', price: 12490, cost: 8600, stock: 12, status: 'Low Stock' },
  { name: 'Usha SteamPro Garment Steamer', sku: 'HOM-SGS-016', category: 'Home Appliances', price: 2799, cost: 1340, stock: 66, status: 'Active' },
  { name: 'Mi Robot Vacuum-Mop 2', sku: 'HOM-ARV-017', category: 'Home Appliances', price: 17999, cost: 12100, stock: 19, status: 'Low Stock' },
  { name: 'Milton Euroline Electric Kettle', sku: 'HOM-CTL-018', category: 'Home Appliances', price: 1049, cost: 470, stock: 53, status: 'Active' },
  { name: 'The Growth Mindset', sku: 'BOK-TGM-019', category: 'Books', price: 399, cost: 165, stock: 210, status: 'Active' },
  { name: 'Data-Driven Commerce', sku: 'BOK-DDC-020', category: 'Books', price: 549, cost: 228, stock: 146, status: 'Active' },
  { name: 'The Lean Startup', sku: 'BOK-TLS-021', category: 'Books', price: 499, cost: 199, stock: 178, status: 'Active' },
  { name: 'Deep Work', sku: 'BOK-DWK-022', category: 'Books', price: 399, cost: 158, stock: 0, status: 'Out of Stock' },
  { name: 'Atomic Focus', sku: 'BOK-AFC-023', category: 'Books', price: 349, cost: 142, stock: 94, status: 'Active' },
  { name: 'The Art of Analytics', sku: 'BOK-ATA-024', category: 'Books', price: 499, cost: 205, stock: 112, status: 'Active' },
]

const customerSeeds: { name: string; city: string }[] = [
  { name: 'Aarav Sharma', city: 'Mumbai' },
  { name: 'Priya Patel', city: 'Ahmedabad' },
  { name: 'Rohan Mehta', city: 'Bengaluru' },
  { name: 'Ananya Iyer', city: 'Chennai' },
  { name: 'Kabir Singh', city: 'Delhi' },
  { name: 'Meera Nair', city: 'Kochi' },
  { name: 'Arjun Desai', city: 'Pune' },
  { name: 'Sofia Khan', city: 'Hyderabad' },
  { name: 'Vikram Rao', city: 'Bengaluru' },
  { name: 'Neha Gupta', city: 'Jaipur' },
  { name: 'Aditya Verma', city: 'Lucknow' },
  { name: 'Ishita Bose', city: 'Kolkata' },
  { name: 'Rahul Kapoor', city: 'Delhi' },
  { name: 'Sara Ali', city: 'Hyderabad' },
  { name: 'Karan Malhotra', city: 'Mumbai' },
  { name: 'Divya Reddy', city: 'Chennai' },
  { name: 'Siddharth Joshi', city: 'Pune' },
  { name: 'Aisha Sheikh', city: 'Mumbai' },
  { name: 'Nikhil Menon', city: 'Kochi' },
  { name: 'Pooja Agarwal', city: 'Jaipur' },
  { name: 'Yash Thakur', city: 'Lucknow' },
  { name: 'Riya Chawla', city: 'Delhi' },
  { name: 'Dev Patel', city: 'Ahmedabad' },
  { name: 'Tanvi Shah', city: 'Surat' },
  { name: 'Manav Bhatia', city: 'Chandigarh' },
  { name: 'Zoya Ahmed', city: 'Hyderabad' },
  { name: 'Harsh Vardhan', city: 'Kolkata' },
  { name: 'Kavya Pillai', city: 'Chennai' },
  { name: 'Sameer Kulkarni', city: 'Pune' },
  { name: 'Naina Saxena', city: 'Lucknow' },
  { name: 'Abhay Yadav', city: 'Delhi' },
  { name: 'Tara D\u2019Souza', city: 'Goa' },
]

// Combine a handful of first and last names to build a larger, still
// deterministic customer base. 6,800 orders across only 32 customers would
// produce implausibly high lifetime order counts (700+ for the top buyer).
const generatedFirstNames = [
  'Aarohi', 'Advait', 'Akash', 'Amara', 'Anika', 'Arnav',
  'Avni', 'Dhruv', 'Diya', 'Ishaan', 'Kiara', 'Krish',
]
const generatedLastNames = [
  'Bansal', 'Chopra', 'Dutta', 'Gill', 'Jain', 'Kaur', 'Khanna', 'Mahajan',
]
const generatedCities = [
  'Mumbai', 'Delhi', 'Bengaluru', 'Pune', 'Hyderabad', 'Chennai',
  'Kolkata', 'Ahmedabad', 'Jaipur', 'Surat', 'Lucknow', 'Kochi',
  'Chandigarh', 'Indore', 'Nagpur', 'Goa',
]
const allCustomerSeeds = [
  ...customerSeeds,
  ...generatedFirstNames.flatMap((first, firstIndex) =>
    generatedLastNames.map((last, lastIndex) => ({
      name: `${first} ${last}`,
      city: generatedCities[(firstIndex * generatedLastNames.length + lastIndex) % generatedCities.length],
    })),
  ),
]

const createRng = (seed: number) => {
  let value = seed
  return () => {
    value |= 0
    value = (value + 0x6d2b79f5) | 0
    let t = Math.imul(value ^ (value >>> 15), 1 | value)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pickWeighted = <T,>(items: T[], weights: number[], random: () => number): T => {
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let roll = random() * total
  for (let index = 0; index < items.length; index += 1) {
    roll -= weights[index]
    if (roll <= 0) return items[index]
  }
  return items[items.length - 1]
}

const round = (value: number): number => Math.round(value * 100) / 100

const buildData = () => {
  const random = createRng(20261110)
  const today = startOfDay(new Date())
  const dataStart = startOfMonth(addMonths(today, -39))
  const totalDays = diffDays(dataStart, today)

  const products: Product[] = productSeeds.map((seed, index) => ({
    ...seed,
    id: `PRD-${String(index + 1).padStart(3, '0')}`,
    createdAt: toDateKey(addDays(dataStart, Math.floor(random() * 500))),
  }))

  const recentWindow = Math.max(1, totalDays - 366)
  const recentCount = Math.max(10, Math.round(allCustomerSeeds.length * 0.2))
  const olderCount = Math.max(1, allCustomerSeeds.length - recentCount)

  const customers: Customer[] = allCustomerSeeds.map((seed, index) => {
    // Spread older customers evenly across the first three years with a little
    // jitter, and let the final fifth join during the last twelve months. This
    // keeps new-vs-returning analytics realistic and ensures the dataset has
    // customers from the very first day of history.
    const jitter = Math.floor(random() * 25) - 12
    const joinOffset =
      index < allCustomerSeeds.length - recentCount
        ? Math.min(
            recentWindow - 1,
            Math.max(0, Math.floor((index / Math.max(1, olderCount - 1)) * recentWindow) + jitter),
          )
        : totalDays - 1 - Math.floor(random() * 365)

    return {
      id: `CUS-${String(index + 1).padStart(3, '0')}`,
      name: seed.name,
      email: `${seed.name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
      phone: `+91 9${String(800000000 + Math.floor(random() * 199999999)).slice(0, 9)}`,
      city: seed.city,
      joinedAt: toDateKey(addDays(dataStart, joinOffset)),
    }
  })

  const customerWeights = customers.map((_, index) => (index < 8 ? 1.8 : index < 20 ? 1.4 : 1))
  const customerWeightMap = new Map(
    customers.map((customer, index) => [customer.id, customerWeights[index]]),
  )
  const customerJoinOffset = new Map(
    customers.map((customer) => [
      customer.id,
      diffDays(dataStart, parseDate(customer.joinedAt)) - 1,
    ]),
  )
  const productsByCategory = categories.map((category) =>
    products.filter((product) => product.category === category.name),
  )
  const categoryWeights = [0.39, 0.26, 0.21, 0.14]

  const orders: Order[] = []
  const orderCount = 6800

  for (let index = 0; index < orderCount; index += 1) {
    const recency = 1 - Math.pow(random(), 1.28)
    const dayOffset = Math.min(totalDays - 1, Math.floor(recency * totalDays))
    const date = addDays(dataStart, dayOffset)
    date.setHours(8 + Math.floor(random() * 14), Math.floor(random() * 60), Math.floor(random() * 60), 0)
    if (date.getTime() > Date.now()) {
      date.setTime(Date.now() - Math.floor(random() * 3_600_000))
    }

    // Only customers who have already joined can place an order.
    const eligibleCustomers = customers.filter(
      (customer) => (customerJoinOffset.get(customer.id) ?? 0) <= dayOffset,
    )
    if (eligibleCustomers.length === 0) continue

    const customer = pickWeighted(
      eligibleCustomers,
      eligibleCustomers.map((entry) => customerWeightMap.get(entry.id) ?? 1),
      random,
    )

    const itemCount = random() < 0.46 ? 1 : random() < 0.72 ? 2 : 3
    const chosen = new Set<string>()
    const items: OrderItem[] = []

    for (let itemIndex = 0; itemIndex < itemCount; itemIndex += 1) {
      const categoryIndex = pickWeighted(
        [0, 1, 2, 3],
        categoryWeights,
        random,
      )
      const pool = productsByCategory[categoryIndex]
      const product = pool[Math.floor(random() * pool.length)]
      if (chosen.has(product.id)) continue
      chosen.add(product.id)
      const quantityRoll = random()
      const quantity = quantityRoll < 0.56 ? 1 : quantityRoll < 0.87 ? 2 : 3
      items.push({
        productId: product.id,
        name: product.name,
        category: product.category,
        quantity,
        unitPrice: product.price,
        unitCost: product.cost,
      })
    }

    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
    const discount = random() < 0.38 ? round(subtotal * (0.03 + random() * 0.12)) : 0
    const shippingFee = subtotal >= 100 ? 0 : 6.99
    const total = round(subtotal - discount + shippingFee)

    const age = Math.floor((Date.now() - date.getTime()) / 86_400_000)
    let orderStatus: OrderStatus
    let paymentStatus: PaymentStatus

    if (age <= 1) {
      orderStatus = random() < 0.72 ? 'Processing' : 'Shipped'
      paymentStatus = random() < 0.62 ? 'Paid' : 'Pending'
    } else if (age <= 5) {
      orderStatus = random() < 0.68 ? 'Shipped' : random() < 0.55 ? 'Delivered' : 'Processing'
      paymentStatus = random() < 0.88 ? 'Paid' : 'Pending'
    } else if (age <= 10) {
      orderStatus = random() < 0.68 ? 'Delivered' : 'Shipped'
      paymentStatus = 'Paid'
    } else {
      const statusRoll = random()
      orderStatus = statusRoll < 0.9 ? 'Delivered' : statusRoll < 0.94 ? 'Cancelled' : statusRoll < 0.97 ? 'Returned' : 'Shipped'
      if (orderStatus === 'Cancelled' || orderStatus === 'Returned') {
        paymentStatus = random() < 0.84 ? 'Refunded' : 'Paid'
      } else {
        paymentStatus = random() < 0.965 ? 'Paid' : random() < 0.5 ? 'Pending' : 'Failed'
      }
    }

    if (paymentStatus === 'Failed') {
      orderStatus = 'Processing'
    }

    const channelRoll = random()
    const channel: SalesChannel =
      channelRoll < 0.46 ? 'Website' : channelRoll < 0.81 ? 'Mobile App' : 'Marketplace'

    orders.push({
      id: `ORD-${date.getFullYear()}-${String(1000 + index).padStart(4, '0')}`,
      customerId: customer.id,
      date: date.toISOString(),
      items,
      paymentStatus,
      orderStatus,
      channel,
      shippingFee,
      discount,
      total,
    })
  }

  orders.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  // Ensure every customer has at least one order after joining so the
  // acquisition chart and customer table stay logically consistent. Customers
  // who never ordered would show zero lifetime spend and break the demo story.
  for (const customer of customers) {
    const customerOrders = orders.filter((order) => order.customerId === customer.id)
    if (customerOrders.length > 0) continue

    const joinOffset = customerJoinOffset.get(customer.id) ?? 0
    const orderDate = addDays(dataStart, Math.min(totalDays - 1, joinOffset + 3))
    orderDate.setHours(10 + Math.floor(random() * 9), Math.floor(random() * 60), 0, 0)
    const product = products[Math.floor(random() * products.length)]
    const quantity = 1 + Math.floor(random() * 2)
    const subtotal = product.price * quantity
    const shippingFee = subtotal >= 100 ? 0 : 6.99
    const age = Math.ceil((Date.now() - orderDate.getTime()) / 86_400_000)
    orders.push({
      id: `ORD-${orderDate.getFullYear()}-${String(1000 + orders.length).padStart(4, '0')}`,
      customerId: customer.id,
      date: orderDate.toISOString(),
      items: [
        {
          productId: product.id,
          name: product.name,
          category: product.category,
          quantity,
          unitPrice: product.price,
          unitCost: product.cost,
        },
      ],
      paymentStatus: age <= 1 ? 'Pending' : 'Paid',
      orderStatus: age <= 1 ? 'Processing' : age <= 5 ? 'Shipped' : 'Delivered',
      channel: 'Website',
      shippingFee,
      discount: 0,
      total: round(subtotal + shippingFee),
    })
  }

  orders.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  return { products, customers, orders }
}

const dataset = buildData()

export const mockProducts = dataset.products
export const mockCustomers = dataset.customers
export const mockOrders = dataset.orders

export const currentUser = {
  name: 'Yasar Memon',
  email: 'yasar@shopsmart.io',
  role: 'Store Administrator',
  phone: '+91 98765 43210',
  timezone: 'Asia/Kolkata (GMT+5:30)',
  joined: 'January 2025',
}

export const notifications: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'New order received',
    description: 'Aarav Sharma placed an order worth $429.00',
    time: '4 min ago',
    icon: 'order',
    unread: true,
  },
  {
    id: 'notif-2',
    title: 'Low stock warning',
    description: 'FrostLine Mini Fridge has only 12 units left',
    time: '26 min ago',
    icon: 'stock',
    unread: true,
  },
  {
    id: 'notif-3',
    title: 'Weekly report is ready',
    description: 'Your October performance summary is available',
    time: '2 hours ago',
    icon: 'report',
    unread: true,
  },
  {
    id: 'notif-4',
    title: 'VIP customer milestone',
    description: 'Priya Patel crossed $5,000 in lifetime spend',
    time: 'Yesterday',
    icon: 'customer',
    unread: false,
  },
]
