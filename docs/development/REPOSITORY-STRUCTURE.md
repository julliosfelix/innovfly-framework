# InnovFly — Repository Structure

## Purpose
Defines where InnovFly repositories live and the boundaries between Framework, Products and Templates.

## Local layout
```text
D:\Dev\InnovFly\
├── framework\
│   └── innovfly-framework\
├── products\
│   └── innovfly-comprasfly\
└── templates\
    └── innovfly-product-template\
```

## Framework
`framework/innovfly-framework/` contains reusable platform capabilities and shared infrastructure. It must not contain Product-specific business rules.

Framework uses `capabilities/` for platform capabilities.

## Products
`products/innovfly-comprasfly/` and future Products are independent repositories. Product domain code belongs under each Product's `modules/`.

Products consume the Framework; they do not become part of it.

## Product Template
`templates/innovfly-product-template/` is the starting point for new Products. It is not a commercial Product.

## Git boundary
Each repository has its own Git history. Do not initialize Git at `D:\Dev\InnovFly`.

## AI workspace boundary
Open one repository per Claude Code workspace. Do not use `D:\Dev\InnovFly` as a single workspace spanning Framework and Products.

## Visibility
Intended separation:
```text
PUBLIC
├── innovfly-framework
└── innovfly-product-template

PRIVATE
├── innovfly-comprasfly
└── future commercial Products
```
Visibility is an operational decision and must not be inferred only from folder names.
