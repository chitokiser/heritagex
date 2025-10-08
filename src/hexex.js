/**
 * This script is responsible for rendering the candlestick chart on the hexex.html page.
 * It fetches round data from the hexbank smart contract and uses Chart.js to display it.
 */

// Function to draw the candlestick chart, with Korean translations
function drawCandlestickChart(canvasId, dataPoints) {
    const ctx = document.getElementById(canvasId).getContext('2d');

    const data = {
        datasets: [{
            label: 'HEXEX 가격 (ETH)', // Translated
            data: dataPoints
        }]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            x: {
                type: 'time',
                time: {
                    unit: 'day',
                    tooltipFormat: 'PPpp',
                },
                title: {
                    display: true,
                    text: '라운드 (시간)' // Translated
                }
            },
            y: {
                title: {
                    display: true,
                    text: '가격 (ETH)' // Translated
                }
            }
        },
        plugins: {
            tooltip: {
                callbacks: {
                    label: function(context) {
                        const datapoint = context.raw;
                        return [
                            `시가: ${datapoint.o}`,
                            `고가: ${datapoint.h}`,
                            `저가: ${datapoint.l}`,
                            `종가: ${datapoint.c}`
                        ];
                    }
                }
            }
        }
    };

    new Chart(ctx, {
        type: 'candlestick',
        data: data,
        options: options
    });
}

// Main async function to load and display the chart data
async function loadHexexChart() {
    const chartContainer = document.querySelector('.chart-container');
    try {
        if (typeof ethers === 'undefined') {
            console.error('Ethers.js is not loaded.');
            if(chartContainer) chartContainer.innerHTML = '<p style="color: red;">오류: Ethers.js 라이브러리를 불러오지 못했습니다.</p>';
            return;
        }

        if (typeof hexbankContract === 'undefined') {
            console.error('hexbankContract is not initialized.');
            if(chartContainer) chartContainer.innerHTML = '<p style="color: red;">오류: 컨트랙트 데이터를 불러올 수 없습니다. 나중에 다시 시도해주세요.</p>';
            return;
        }

        console.log('Fetching round data...');
        const currentRound = await g4();
        console.log(`Current round is: ${currentRound}`);

        if (!currentRound || currentRound == 0) {
            console.log('No rounds found or contract not ready.');
            if(chartContainer) chartContainer.innerHTML = '<p>아직 표시할 차트 데이터가 없습니다.</p>';
            return;
        }

        const chartData = [];
        const today = new Date();

        for (let i = 1; i <= currentRound; i++) {
            const roundData = await g5(i);
            
            if (roundData && roundData.startPrice && roundData.startPrice.toString() !== '0') {
                // Use ethers.js to format Wei to Ether
                const openPrice = ethers.utils.formatEther(roundData.startPrice.toString());
                const highPrice = ethers.utils.formatEther(roundData.highPrice.toString());
                const lowPrice = ethers.utils.formatEther(roundData.lowPrice.toString());
                const closePrice = ethers.utils.formatEther(roundData.endPrice.toString());

                const dataPoint = {
                    x: new Date(today.getTime() - (currentRound - i) * 24 * 60 * 60 * 1000).getTime(),
                    o: parseFloat(openPrice),
                    h: parseFloat(highPrice),
                    l: parseFloat(lowPrice),
                    c: parseFloat(closePrice)
                };
                chartData.push(dataPoint);
            }
        }

        if (chartData.length > 0) {
            console.log(`Processed ${chartData.length} data points for charting.`);
            drawCandlestickChart('candlestick-chart', chartData);
        } else {
            console.log('No valid round data to display on the chart.');
            if(chartContainer) chartContainer.innerHTML = '<p>아직 표시할 차트 데이터가 없습니다.</p>';
        }

    } catch (error) {
        console.error('Error loading HEXEX chart:', error);
        if(chartContainer) chartContainer.innerHTML = `<p style="color: red;">차트 로딩 실패: ${error.message}</p>`;
    }
}

window.addEventListener('load', () => {
    setTimeout(loadHexexChart, 500);
});