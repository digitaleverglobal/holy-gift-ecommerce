import React from "react";

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-white py-12">
      <div className=" max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Company Info */}
          <div>
            <h3 className="text-xl font-bold text-emerald-400 mb-4">ahbab</h3>
            <div className="space-y-2 text-sm">
              <p className="flex items-start">
                <span className="text-emerald-400 mr-2">📍</span>
                Shop-182, Gov. New Market, Dhaka-1205
                <br />
                Bangladesh
              </p>
              <p className="flex items-center">
                <span className="text-emerald-400 mr-2">✉️</span>
                contact@ahbabshop.com
              </p>
              <p className="flex items-center">
                <span className="text-emerald-400 mr-2">📞</span>
                01644311977
              </p>
            </div>
          </div>

          {/* Shop Address */}
          <div>
            <h4 className="font-semibold mb-4">Shop Address</h4>
            <div className="space-y-2 text-sm">
              <p className="flex items-start">
                <span className="text-emerald-400 mr-2">📍</span>
                Shop-182, Gov. New Market, Dhaka-1205
                <br />
                Bangladesh
              </p>
              <p className="flex items-center">
                <span className="text-emerald-400 mr-2">✉️</span>
                contact@ahbabshop.com
              </p>
              <p className="flex items-center">
                <span className="text-emerald-400 mr-2">📞</span>
                01644311977
              </p>
            </div>
          </div>

          {/* Policies */}
          <div>
            <h4 className="font-semibold mb-4">Policies</h4>
            <div className="space-y-2 text-sm">
              <a
                href="#"
                className="block hover:text-emerald-400 transition-colors"
              >
                Refund & Returned
              </a>
              <a
                href="#"
                className="block hover:text-emerald-400 transition-colors"
              >
                About Us
              </a>
              <a
                href="#"
                className="block hover:text-emerald-400 transition-colors"
              >
                Privacy Policy
              </a>
              <a
                href="#"
                className="block hover:text-emerald-400 transition-colors"
              >
                Terms & Conditions
              </a>
            </div>
          </div>

          {/* Follow Us */}
          <div>
            <h4 className="font-semibold mb-4">Follow Us</h4>
            <div className="flex space-x-4 mb-4">
              <a
                href="#"
                className="text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Facebook
              </a>
              <a
                href="#"
                className="text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Instagram
              </a>
              <a
                href="#"
                className="text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                YouTube
              </a>
            </div>
            <div className="bg-gray-800 p-4 rounded-lg">
              <img
                src="https://images.pexels.com/photos/1143754/pexels-photo-1143754.jpeg?auto=compress&cs=tinysrgb&w=400"
                alt="Social media preview"
                className="w-full h-24 object-cover rounded"
              />
            </div>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="border-t border-gray-700 mt-8 pt-8">
          <div className="flex flex-wrap items-center justify-between">
            <div className="text-sm text-gray-400">
              Pay With: Visa, Mastercard, American Express, bKash, Nagad,
              Rocket, and more...
            </div>
            <div className="text-sm text-gray-400">
              Verified by SSL Commerce
            </div>
          </div>
        </div>

        <div className="border-t border-gray-700 mt-4 pt-4 text-center text-sm text-gray-400">
          <p>&copy; 2024 ahbab. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
