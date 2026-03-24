export const services = [
  {
    id: "cut",
    name: "Haircut",
    fullPrice: 30,
    deposit: 10
  },
  {
    id: "beard",
    name: "Beard Trim",
    fullPrice: 20,
    deposit: 5
  },
  {
    id: "kids",
    name: "Kids Cut",
    fullPrice: 25,
    deposit: 10
  }
];

export type ServiceConfig = typeof services[number];
