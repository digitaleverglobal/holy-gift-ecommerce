export const formatColumnName = (name: string) => {
  // Check if there's a dot (.) in the string
  if (name.includes(".")) {
    // Get the part before the dot
    const beforeDot = name.split(".")[0];

    // Replace underscores with spaces and capitalize the words
    return beforeDot
      .split("_")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  // If there's no dot, just replace underscores with spaces and capitalize
  return name
    .split("_")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};
