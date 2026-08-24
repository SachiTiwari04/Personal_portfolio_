import Scene from "./Scene";
import CharacterErrorBoundary from "./CharacterErrorBoundary";

const CharacterModel = () => {
  return (
    <CharacterErrorBoundary>
      <Scene />
    </CharacterErrorBoundary>
  );
};

export default CharacterModel;
