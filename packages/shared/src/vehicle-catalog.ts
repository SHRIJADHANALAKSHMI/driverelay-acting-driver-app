import type { VehicleType } from './enums.js';

export interface VehicleCatalogModel {
  model: string;
  colors?: readonly string[];
}

export interface VehicleCatalogManufacturer {
  manufacturer: string;
  models: readonly string[];
}

export const GENERIC_COLOR_PALETTE = [
  'Pearl White',
  'Arctic White',
  'Metallic Silver',
  'Graphite Grey',
  'Midnight Black',
  'Matte Black',
  'Racing Red',
  'Candy Red',
  'Royal Blue',
  'Deep Ocean Blue',
  'Sunrise Orange',
  'Champagne Gold',
  'Bronze',
  'Rosewood Wine',
  'Forest Green',
  'Neon Green',
  'Techno Blue',
  'Copper',
  'Beige',
] as const;

export const VEHICLE_CATALOG: Record<
  VehicleType,
  {
    manufacturers: readonly string[];
    sampleModels: Record<string, readonly string[]>;
  }
> = {
  BIKE: {
    manufacturers: [
      'Hero MotoCorp',
      'Honda Motorcycle & Scooter India',
      'TVS Motor Company',
      'Bajaj Auto',
      'Royal Enfield',
      'India Yamaha Motor',
      'Suzuki Motorcycle India',
      'KTM (Bajaj)',
      'Jawa/Yezdi (Classic Legends)',
      'Ola Electric',
      'Ather Energy',
      'Piaggio (Vespa)',
      'Kawasaki India',
      'Harley-Davidson (Hero)',
      'Triumph Motorcycles India',
      'Suzuki (Access/Burgman)',
    ],
    sampleModels: {
      'Hero MotoCorp': ['Splendor Plus', 'HF Deluxe', 'Passion Pro', 'Glamour', 'Xtreme 160R', 'Xpulse 200'],
      'Honda Motorcycle & Scooter India': ['Activa 6G', 'Shine', 'Unicorn', 'SP125', 'Hornet 2.0'],
      'TVS Motor Company': ['Jupiter', 'Apache RTR 160', 'Ntorq 125', 'Raider 125', 'iQube Electric'],
      'Bajaj Auto': ['Pulsar 150', 'Pulsar NS200', 'Platina', 'CT 100', 'Avenger Street 160'],
      'Royal Enfield': ['Classic 350', 'Bullet 350', 'Hunter 350', 'Himalayan', 'Meteor 350'],
      'India Yamaha Motor': ['FZ-S', 'R15', 'MT-15', 'RayZR 125'],
      'Ola Electric': ['S1 Pro', 'S1 Air', 'S1 X'],
      'Ather Energy': ['450X', '450S', 'Rizta'],
    },
  },
  CAR: {
    manufacturers: [
      'Maruti Suzuki',
      'Hyundai Motor India',
      'Tata Motors',
      'Mahindra & Mahindra',
      'Kia India',
      'Toyota Kirloskar Motor',
      'Honda Cars India',
      'Volkswagen India',
      'Skoda Auto India',
      'MG Motor India',
      'Renault India',
      'Nissan India',
      'Citroen India',
      'Jeep India',
      'BYD India',
      'Mercedes-Benz India',
      'BMW India',
      'Audi India',
      'Volvo Car India',
      'Land Rover India',
      'Lexus India',
    ],
    sampleModels: {
      'Maruti Suzuki': ['Swift', 'Baleno', 'WagonR', 'Alto K10', 'Brezza', 'Ertiga', 'Dzire', 'Grand Vitara'],
      'Hyundai Motor India': ['Creta', 'Venue', 'i20', 'Verna', 'Exter', 'Grand i10 Nios'],
      'Tata Motors': ['Nexon', 'Punch', 'Tiago', 'Tigor', 'Harrier', 'Safari', 'Altroz'],
      'Mahindra & Mahindra': ['Scorpio-N', 'XUV700', 'Thar', 'Bolero', 'XUV300'],
      'Kia India': ['Seltos', 'Sonet', 'Carens'],
      'Toyota Kirloskar Motor': ['Innova Crysta', 'Fortuner', 'Glanza', 'Urban Cruiser Hyryder'],
      'Honda Cars India': ['City', 'Amaze', 'Elevate'],
    },
  },
  COMMERCIAL: {
    manufacturers: [
      'Tata Motors (Commercial Vehicles)',
      'Ashok Leyland',
      'Mahindra Trucks & Buses',
      'VE Commercial Vehicles (Eicher)',
      'Force Motors',
      'Daimler India (BharatBenz)',
      'Isuzu Motors India',
      'SML Isuzu',
      'Bajaj Auto (3-wheelers)',
      'Piaggio Vehicles (3-wheelers)',
      'Atul Auto (3-wheelers)',
      'Maruti Suzuki (Super Carry)',
    ],
    sampleModels: {
      'Tata Motors (Commercial Vehicles)': ['Ace', 'Intra V30', '407 Gold', 'Signa', 'Winger'],
      'Ashok Leyland': ['Dost', 'Bada Dost', 'Partner'],
      'Mahindra Trucks & Buses': ['Bolero Pickup', 'Jeeto', 'Furio'],
      'VE Commercial Vehicles (Eicher)': ['Pro 2049', 'Pro 3015'],
      'Bajaj Auto (3-wheelers)': ['RE Compact', 'Maxima'],
      'Piaggio Vehicles (3-wheelers)': ['Ape Xtra', 'Ape E-City (electric)'],
    },
  },
  OTHER: {
    manufacturers: ['Other / Not listed'],
    sampleModels: {},
  },
};
