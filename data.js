// OLIVIA COFFEE POS - Menu Data
// This file acts as a JSON store for the default menu data.

var defaultMenuData = [
    {
        category: "Crepes", icon: "bi-disc", isUSD: false,
        items: [
            { id: "c1", name: "White Crepe", price: 450000 },
            { id: "c2", name: "Oreo Crepe", price: 500000 },
            { id: "c3", name: "Lotus Crepe", price: 500000 },
            { id: "c4", name: "Nutella Crepe", price: 600000 },
            { id: "c5", name: "Brownie Crepe", price: 600000 },
            { id: "c6", name: "Belgian Crepe", price: 600000 },
            { id: "c7", name: "Kinder Crepe", price: 750000 },
        ]
    },
    {
        category: "Mini Pancakes", icon: "bi-circle", isUSD: false,
        items: [
            { id: "mp1", name: "Mini Pancakes (6 PCS)", basePrice: 0, hasVariants: true, variantsType: "options", options: [{ name: "3 Sauces", price: 400000 }, { name: "4 Sauces", price: 500000 }] },
            { id: "mp2", name: "Mini Pancakes (12 PCS)", basePrice: 0, hasVariants: true, variantsType: "options", options: [{ name: "3 Sauces", price: 650000 }, { name: "4 Sauces", price: 750000 }] }
        ]
    },
    {
        category: "Saj", icon: "bi-pie-chart", isUSD: false,
        items: [
            { id: "s1", name: "Zaatar Saj", price: 150000 },
            { id: "s2", name: "Keshek Saj", price: 200000 },
            { id: "s3", name: "Jebneh Saj", price: 250000 },
        ]
    },
    {
        category: "Bouza", icon: "bi-cup", isUSD: false,
        items: [
            { id: "b1", name: "Bouza Cone", basePrice: 0, hasVariants: true, variantsType: "sizes", options: [{ name: "Small", price: 100000 }, { name: "Medium", price: 180000 }, { name: "Large", price: 200000 }] },
            { id: "b2", name: "Bouza Cup", basePrice: 0, hasVariants: true, variantsType: "sizes", options: [{ name: "Small", price: 100000 }, { name: "Medium", price: 200000 }, { name: "Large", price: 150000 }] }
        ]
    },
    {
        category: "Fresh Juices", icon: "bi-cup-straw", isUSD: false,
        items: [
            { id: "fj1", name: "Strawberry Juice", basePrice: 0, hasVariants: true, variantsType: "sizes", options: [{name: "Small", price: 130000}, {name: "Medium", price: 200000}, {name: "Large", price: 250000}] },
            { id: "fj2", name: "Mango Juice", basePrice: 0, hasVariants: true, variantsType: "sizes", options: [{name: "Small", price: 200000}, {name: "Medium", price: 250000}, {name: "Large", price: 300000}] },
            { id: "fj3", name: "Lemonade", basePrice: 0, hasVariants: true, variantsType: "sizes", options: [{name: "Small", price: 150000}, {name: "Medium", price: 200000}, {name: "Large", price: 300000}] },
            { id: "fj4", name: "Mint Lemonade", basePrice: 0, hasVariants: true, variantsType: "sizes", options: [{name: "Small", price: 200000}, {name: "Medium", price: 250000}, {name: "Large", price: 350000}] },
            { id: "fj5", name: "Cocktail Juice", basePrice: 0, hasVariants: true, variantsType: "sizes", options: [{name: "Small", price: 250000}, {name: "Medium", price: 300000}, {name: "Large", price: 400000}] },
            { id: "fj6", name: "Shekaf", basePrice: 0, hasVariants: true, variantsType: "sizes", options: [{name: "Small", price: 400000}, {name: "Medium", price: 500000}, {name: "Large", price: 600000}] },
            { id: "fj7", name: "Avocado", basePrice: 0, hasVariants: true, variantsType: "sizes", options: [{name: "Small", price: 450000}, {name: "Medium", price: 550000}, {name: "Large", price: 650000}] },
            { id: "fj8", name: "Orange & Carrot", price: 0, isAskServer: true }
        ]
    },
    {
        category: "Hot Drinks", icon: "bi-cup-hot", isUSD: true,
        items: [
            { id: "hd1", name: "Single Espresso", price: 1.5 },
            { id: "hd2", name: "Double Espresso", price: 2.25 },
            { id: "hd3", name: "Caramel Latte", price: 4 },
            { id: "hd4", name: "Chocolate Latte", price: 4 },
            { id: "hd5", name: "Tea", price: 1 },
            { id: "hd6", name: "3 in 1", price: 1.1 },
            { id: "hd7", name: "Nescafe", price: 3 },
        ]
    },
    {
        category: "Shisha", icon: "bi-wind", isUSD: true,
        items: [
            { id: "sh1", name: "Two Apples Shisha", price: 6 },
            { id: "sh2", name: "Lemon Mint Shisha", price: 6 },
            { id: "sh3", name: "Tambac Shisha", price: 7 },
            { id: "sh4", name: "Ajami Shisha", price: 8 },
        ]
    },
    {
        category: "Milkshakes", icon: "bi-cup-straw", isUSD: true,
        items: [
            { id: "ms1", name: "Milkshake", basePrice: 5.5, hasVariants: true, variantsType: "flavors", options: [{ name: "Lotus", price: 0 }, { name: "Caramel", price: 0 }, { name: "Oreo", price: 0 }, { name: "Nutella", price: 0 }, { name: "Strawberry", price: 0 }, { name: "Blueberry", price: 0 }, { name: "Vanilla", price: 0 }] }
        ]
    },
    {
        category: "Smoothies", icon: "bi-cup-straw", isUSD: true,
        items: [
            { id: "sm1", name: "Smoothie", basePrice: 4.5, hasVariants: true, variantsType: "flavors", options: [{ name: "Strawberry", price: 0 }, { name: "Blueberry", price: 0 }, { name: "Mango", price: 0 }, { name: "Passion Fruit", price: 0 }, { name: "Mixed Berries", price: 0 }] }
        ]
    },
    {
        category: "Frappes", icon: "bi-cup-hot-fill", isUSD: true,
        items: [
            { id: "fr1", name: "Frappe", basePrice: 5, hasVariants: true, variantsType: "flavors", options: [{ name: "Caramel", price: 0 }, { name: "Coffee", price: 0 }, { name: "Chocolate", price: 0 }, { name: "Non Coffee", price: 0 }, { name: "Strawberry", price: 0 }, { name: "Mango", price: 0 }] }
        ]
    },
    {
        category: "Special Juices", icon: "bi-cup-straw", isUSD: true,
        items: [
            { id: "spj1", name: "Passion & Strawberry", price: 4.5 },
            { id: "spj2", name: "Blue Hawaii", price: 4.5 }
        ]
    },
    {
        category: "Cold Drinks", icon: "bi-droplet-fill", isUSD: false,
        items: [
            { id: "cd1", name: "Dark Blue With Ice", price: 150000 },
            { id: "cd2", name: "Add Syrup", price: 50000 },
            { id: "cd3", name: "Small Water", price: 60000 },
            { id: "cd4", name: "Large Water", price: 200000 },
            { id: "cd5", name: "Laziza", price: 200000 },
        ]
    }
];