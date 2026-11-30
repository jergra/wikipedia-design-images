import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';

export default function Home() {
  const [imageData, setImageData] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [error, setError] = useState(null);
  const imageDataRef = useRef(null); // Ref to store the latest imageData

  // Function to fetch images
  const fetchImages = async () => {
    try {
      const response = await fetch('/api/design-images');
      const data = await response.json();

      // Don't store error responses or malformed data
      if (!response.ok || !Array.isArray(data.images)) {
        console.error('API error:', data?.error, data?.details);
        // Only show an error if we have nothing to display yet
        if (!imageDataRef.current) {
          setError(data?.details || data?.error || 'Failed to load images');
        }
        return;
      }

      setError(null);
      setImageData(data);
      imageDataRef.current = data; // Update the ref with the latest data
      setCurrentImageIndex(0);
    } catch (err) {
      console.error('Failed to fetch images', err);
      if (!imageDataRef.current) {
        setError('Failed to load images');
      }
    }
  };

  // Initial fetch and periodic updates
  useEffect(() => {
    fetchImages(); // Initial fetch

    // Fetch new images every 6 minutes
    const imageInterval = setInterval(fetchImages, 6 * 60 * 1000);

    // Image rotation interval
    const rotationInterval = setInterval(() => {
      const images = imageDataRef.current?.images;
      if (images && images.length > 0) {
        setCurrentImageIndex((prevIndex) => (prevIndex + 1) % images.length);
      }
    }, 18000); // Change image every 18 seconds

    // Cleanup intervals
    return () => {
      clearInterval(imageInterval);
      clearInterval(rotationInterval);
    };
  }, []);

  const images = imageData?.images || [];
  const currentImage = images[currentImageIndex];

  // One return for every state, so the dark background applies to
  // loading and error screens too (no white flash)
  return (
    <div className="container">
      <Head>
        <title>Design Photo Slideshow</title>
      </Head>

      <main>
        {error && !imageData ? (
          <p className="status">Error: {error}</p>
        ) : !imageData ? (
          <p className="status">Loading...</p>
        ) : (
          <>
            <h3>{imageData.topic}</h3>
            <div className="slideshow">
              {currentImage ? (
                <a
                  href={currentImage.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <img
                    src={currentImage.url}
                    alt={currentImage.title}
                    className="slide-image"
                  />
                </a>
              ) : (
                <p className="status">
                  No images found for "{imageData.topic}". Trying again soon...
                </p>
              )}
            </div>
            {currentImage && (
              <p className="credit">
                {currentImage.credit ? `${currentImage.credit} · ` : ''}
                <a
                  href={currentImage.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Wikimedia Commons
                </a>
              </p>
            )}
          </>
        )}
      </main>

      <style jsx global>{`
        html,
        body {
          margin: 0;
          padding: 0;
          background: #0e0e0e;
          color: #d6d6d6;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
            Helvetica, Arial, sans-serif;
        }
        * {
          box-sizing: border-box;
        }
      `}</style>

      <style jsx>{`
        .container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          padding: 0 0.5rem;
        }
        h3 {
          position: absolute;
          top: 4px; /* Position close to the top */
          left: 50%;
          transform: translateX(-50%); /* Center horizontally */
          margin: 0;
          text-align: center;
          z-index: 1; /* Ensure it stays above the images */
          color: #f2f2f2;
          text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
        }
        .slideshow {
          margin-top: 20px;
          width: 100%;
          max-width: 100%;
          text-align: center;
        }
        .slide-image {
          width: 100%; /* Fill screen width */
          height: 90vh; /* Make images larger */
          object-fit: cover; /* Ensure images are cropped properly */
          display: block; /* Prevent inline spacing issues */
        }
        .status {
          color: #9a9a9a;
        }
        .credit {
          text-align: center;
          font-size: 0.8rem;
          margin: 6px 0;
          color: #8a8a8a;
        }
        .credit a {
          color: #b5b5b5;
        }
        .credit a:hover {
          color: #ffffff;
        }
      `}</style>
    </div>
  );
}
