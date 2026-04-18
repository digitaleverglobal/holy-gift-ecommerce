<<<<<<< HEAD
export const formatColumnName = (name: string) => {
  return name
    .split("_")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1)) // Capitalize
    .join(" ");
};
=======
export const formatColumnName = (name: string) => {
  return name
    .split("_")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1)) // Capitalize
    .join(" ");
};
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
