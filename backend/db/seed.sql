-- Sample products. "image" is a filename inside frontend/images (served at /images/<file>)
INSERT INTO products (name, description, price, image, stock, category) VALUES
    ('Neutron Workstation Pro', 'Intel Core i7, 32GB RAM, 1TB NVMe SSD, dual monitor ready', 1499.00, 'desktop.jpg', 8, 'desktop'),
    ('Neutron Office Mini', 'Compact desktop with Ryzen 5, 16GB RAM and 512GB SSD', 699.00, 'desktop.jpg', 15, 'desktop'),
    ('Neutron Creator Tower', 'Ryzen 9, 64GB RAM, RTX 4070 for video editing and 3D', 2299.00, 'desktop.jpg', 4, 'desktop'),

    ('Neutron Air 14', 'Ultralight 14" laptop, 16GB RAM, 512GB SSD, 14h battery', 999.00, 'laptop.jpg', 12, 'laptop'),
    ('Neutron Book 16', '16" display, Core i7, 32GB RAM, 1TB SSD for professionals', 1599.00, 'laptop.jpg', 6, 'laptop'),
    ('Neutron Student 15', 'Affordable 15.6" laptop with Ryzen 5 and 8GB RAM', 549.00, 'laptop.jpg', 20, 'laptop'),

    ('Neutron Wireless Controller', 'Low-latency wireless gamepad with RGB lighting', 69.00, 'gaming.jpg', 30, 'gaming'),
    ('Neutron RGB Mechanical Keyboard', 'Hot-swappable switches with per-key RGB', 129.00, 'gaming.jpg', 18, 'gaming'),
    ('Neutron Gaming Rig X', 'RTX 4080 Super, Ryzen 7 7800X3D, 32GB DDR5', 2799.00, 'gaming.jpg', 3, 'gaming'),

    ('Power Regulator Kit', 'Pack of voltage regulators and MOSFETs for custom builds', 24.00, 'components.jpg', 50, 'components'),
    ('DDR5 32GB Kit', '2x16GB DDR5-6000 CL30 memory kit', 119.00, 'components.jpg', 25, 'components'),
    ('NVMe SSD 2TB', 'PCIe 4.0 NVMe drive, up to 7000 MB/s', 159.00, 'components.jpg', 0, 'components');
