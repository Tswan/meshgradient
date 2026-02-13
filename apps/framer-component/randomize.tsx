import type { ComponentType } from "react"
import { createStore } from "https://framer.com/m/framer/store.js@^1.0.0"

// Learn more: https://www.framer.com/docs/guides/overrides/

/* 
* TODO: Find a better way to initilize the store 
* What ever values in here overwrite the values
* in the editor in framer
*/
const useStore = createStore({
    baseColor: "#0DD1AD",
    colors: [
        { color: "#4653E8", x: 42, y: 100, radius: 10 },
        { color: "#51F598", x: 100, y: 60, radius: 8 },
        { color: "#AC84FA", x: 2, y: 50, radius: 10 },
        { color: "#003CFF", x: 57, y: 0, radius: 10 },
        { color: "#7DFAC6", x: 42, y: 20, radius: 10 },
        { color: "#3BE2FF", x: 68, y: 50, radius: 10 },
        { color: "#6BFFB5", x: 75, y: 59, radius: 1 },
    ],
})

export function randomGradient(Component): ComponentType {
    return (props) => {
        const [store] = useStore()
        return <Component {...props} baseColor={store.baseColor} colors={store.colors} />
    }
}

export function randomBtn(Component): ComponentType {
    return (props) => {
        const [, setStore] = useStore()

        const getRandomInt = (max) => Math.floor(Math.random() * max)

        return (
            <Component
                {...props}
                // whileHover={{ scale: 1.05 }}
                // style={{ userSelect: "none" }}
                onClick={() => {
                    const colorCount = 2 + getRandomInt(5) // 2-6 colors
                    const colors = Array.from({ length: colorCount }, () => ({
                        color: `rgb(${getRandomInt(255)}, ${getRandomInt(255)}, ${getRandomInt(255)})`,
                        x: getRandomInt(100),
                        y: getRandomInt(100),
                        radius: 5 + getRandomInt(20),
                    }))
                    const baseColor = `rgb(${getRandomInt(255)}, ${getRandomInt(255)}, ${getRandomInt(255)})`
                    setStore({ baseColor, colors })
                }}
            />
        )
    }
}
